import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createVowAccounts} from '../lib/vow-accounts.mjs';
import {createPortalIntake} from '../lib/portal-intake.mjs';
import {acceptLead,leadEvent,routeLead,notification,validateLead,retryPending} from '../lib/leads.mjs';
const text='SYNTHETIC nonbinding terms for intake tests only.';
const registration={name:'Synthetic Portal Intake',email:'synthetic@example.invalid',password:'SYNTHETIC-isolated-password-2026',termsAccepted:true,privacyAccepted:true,bonaFideInterest:true,consumerAttestation:true,relationshipAcknowledged:true,portalServiceAcknowledged:true};
const password='SYNTHETIC-isolated-password-2026';
async function fixture(t,deliverVerifiedAccount){
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-portal-intake-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));
 let time=1000;const sent=[];
 const options={directory,termsVersion:'synthetic1',privacyVersion:'synthetic1',termsDigest:createHash('sha256').update(text).digest('hex'),now:()=>time,sendVerification:async m=>sent.push(m),deliverVerifiedAccount};
 const store=createVowAccounts(options);
 const request=async(input=registration)=>{const view=await store.recordTermsView(text);return store.requestVerification({...input,termsReceipt:view.receipt});};
 return {directory,store,options,sent,request,advance:n=>time+=n};
}
test('service acknowledgement and email verification precede durable intake; renewal/login cannot duplicate it',async t=>{
 const jobs=[];const f=await fixture(t,async job=>{jobs.push(job);return {delivered:true,reference:'synthetic-receipt'};});
 await assert.rejects(f.request({...registration,portalServiceAcknowledged:false}),{status:400});assert.equal(f.sent.length,0);
 await f.request();await f.store.deliverVerifiedIntakes();assert.equal(jobs.length,0);
 const session=await f.store.verify(f.sent[0].token,password);assert.equal(jobs.length,0);
 const restarted=createVowAccounts(f.options);
 await Promise.all([restarted.deliverVerifiedIntakes(),f.store.deliverVerifiedIntakes()]);assert.equal(jobs.length,1);
 assert.deepEqual(Object.keys(jobs[0]).sort(),['accountId','acknowledgedAt','asset','city','currentInquiry','email','firstDiscovery','inquiryId','marketingConsent','name','phone','sourcePage','verifiedAt']);
 assert.equal((await restarted.resolveSession(session.sessionToken)).verified,true);
 f.advance(60001);await f.request();await restarted.verify(f.sent[1].token,password);await restarted.login(registration.email,password);await restarted.deliverVerifiedIntakes();assert.equal(jobs.length,1);
 const state=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));
 assert.equal(state.intakes.length,1);assert.equal(state.intakes[0].done,true);assert.equal(state.intakes[0].email,undefined);
 assert.equal(state.accounts[0].consentHistory[0].portalServiceAcknowledged,true);
});
test('failed/queued intake remains durable and retries once due without blocking verified account access',async t=>{
 let calls=0;const f=await fixture(t,async()=>{calls++;if(calls===1)throw Error('synthetic outage');return {delivered:true,reference:'accepted-after-outage'};});
 await f.request();const session=await f.store.verify(f.sent[0].token,password);
 await f.store.deliverVerifiedIntakes();assert.equal(calls,1);assert.equal((await f.store.resolveSession(session.sessionToken)).verified,true);
 const restarted=createVowAccounts(f.options);await restarted.deliverVerifiedIntakes();assert.equal(calls,1);
 f.advance(30001);await restarted.deliverVerifiedIntakes();await restarted.deliverVerifiedIntakes();assert.equal(calls,2);
 const state=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));assert.equal(state.intakes[0].reference,'accepted-after-outage');
});
test('CRM adapter passes only service identity/context, labels acknowledgement accurately and rejects setup test mode',async()=>{
 let raw,opts;const env={FUB_API_KEY:'synthetic',SMTP_HOST:'synthetic',SMTP_USER:'synthetic',SMTP_PASS:'synthetic',MAIL_FROM:'synthetic@example.invalid',PRIME_TEST_MODE:'0'};
 const account={accountId:'00000000-0000-4000-8000-000000000001',name:'Synthetic Portal Intake',email:'synthetic@example.invalid',verifiedAt:1000,acknowledgedAt:900,password:'must-not-pass',listing:{ClosePrice:'must-not-pass'},token:'must-not-pass'};
 const deliver=createPortalIntake({env,accept:async(a,b)=>{raw=a;opts=b;return {status:200,body:{testOnly:false,queued:false,reference:'receipt'}};}});
 assert.equal((await deliver(account)).delivered,true);assert.equal(opts.idempotencyKey,'portal-account:'+account.accountId);
 assert(!JSON.stringify(raw).includes('must-not-pass'));assert.equal(validateLead(raw).kind,'contact');const lead=validateLead(raw,{allowPortal:true});assert.equal(lead.kind,'portal');assert(routeLead(lead).tags.includes('PRIME-Web:Portal-Verified'));assert(!routeLead(lead).tags.some(t=>t.startsWith('PRIME-Web:Asset:')));
 const event=leadEvent(lead);assert(event.message.includes('account-service processing acknowledged'));assert(!event.message.includes('Consent to contact about this inquiry: yes'));
 const mail=notification({id:'synthetic-receipt',lead,channels:{crm:{done:true}}},env);assert(mail.html.includes('Verified PRIME portal account'));assert(mail.text.includes('no agent inquiry or marketing subscription'));
 await assert.rejects(createPortalIntake({env:{...env,PRIME_TEST_MODE:'1'}})(account));
});
test('stable portal identity survives acknowledgement loss after delivery and the ordinary five-minute dedupe window',async t=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-portal-idempotence-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));
 const env={PRIME_TEST_MODE:'1'};const raw={...registration,consent:true,kind:'portal'};const idempotencyKey='portal-account:00000000-0000-4000-8000-000000000001';
 const first=await acceptLead(raw,{env,directory,now:1000,idempotencyKey});
 const second=await acceptLead({...raw,name:'Changed during renewal'},{env,directory,now:1000000,idempotencyKey});
 assert.equal(second.body.reference,first.body.reference);assert.equal(second.body.duplicate,true);assert.equal((await fs.readdir(directory)).length,1);
});
test('lost account acknowledgement after actual mocked delivery recovers without replay, even after ordinary receipt cleanup',async t=>{
 const outbox=await fs.mkdtemp(path.join(os.tmpdir(),'prime-portal-real-pipeline-'));t.after(()=>fs.rm(outbox,{recursive:true,force:true}));
 const calls={event:0,mail:0,task:0};let event,task;let lost=true;
 const env={FUB_API_KEY:'synthetic',SMTP_HOST:'synthetic',SMTP_USER:'synthetic',SMTP_PASS:'synthetic',MAIL_FROM:'synthetic@example.invalid'};
 const opts={env,directory:outbox,now:1000,fetcher:async(u,o)=>{
  if(u.includes('/people?'))return Response.json({people:[{id:99,assignedTo:'Existing owner'}]});
  if(u.includes('/users?'))throw Error('Existing contact owner must not be replaced');
  if(u.includes('/tasks?'))return Response.json({tasks:[]});
  if(u.endsWith('/tasks')){calls.task++;task=JSON.parse(o.body);return Response.json({id:80});}
  calls.event++;event=JSON.parse(o.body);return Response.json({id:99,assignedUserId:88,assignedTo:'Existing owner'},{status:201});
 },sendMail:async()=>{calls.mail++;return {accepted:['info@primebrokerage.ca']};}};
 const adapter=createPortalIntake({env,accept:(raw,o)=>acceptLead(raw,{...opts,...o})});
 const f=await fixture(t,async job=>{const result=await adapter(job);if(lost){lost=false;throw Error('synthetic lost account acknowledgement');}return result;});
 await f.request();await f.store.verify(f.sent[0].token,password);await f.store.deliverVerifiedIntakes();
 assert.deepEqual(calls,{event:1,mail:1,task:1});assert.equal(event.person.id,99);assert.equal(event.person.assignedUserId,undefined);assert.match(task.name,/PRIME portal: account service/);
 opts.now=40*86400000;await retryPending(opts);
 const saved=JSON.parse(await fs.readFile(path.join(outbox,(await fs.readdir(outbox))[0]),'utf8'));assert.equal(saved.lead,undefined);assert.equal(saved.stableIntake,true);
 f.advance(40*86400000);await createVowAccounts(f.options).deliverVerifiedIntakes();
 assert.deepEqual(calls,{event:1,mail:1,task:1});
 const state=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));assert.equal(state.intakes[0].done,true);assert.equal(state.intakes[0].reference,saved.id);
});
test('verified privacy closure blocks sessions, recovery links and pending account service while retaining required history',async t=>{
 let calls=0;const f=await fixture(t,async()=>{calls++;return {delivered:true,reference:'must-not-send'};});await f.request();const auth=await f.store.verify(f.sent[0].token,password);const current=await f.store.resolveSession(auth.sessionToken);f.advance(60001);await f.request();const recovery=f.sent[1].token;
 const before=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));
 assert.deepEqual(await f.store.closeAccount(current.accountId),{closed:true,alreadyClosed:false});
 const reload=createVowAccounts(f.options);assert.equal(await reload.resolveSession(auth.sessionToken),null);await assert.rejects(reload.login(registration.email,password),{status:403});await assert.rejects(reload.verify(recovery,password),{status:401});await assert.rejects(f.request(),{status:403});await reload.deliverVerifiedIntakes();assert.equal(calls,0);
 const after=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));assert.deepEqual(after.accounts[0].consentHistory,before.accounts[0].consentHistory);assert.deepEqual(after.accounts[0].password,before.accounts[0].password);assert(after.intakes[0].heldAt);assert.equal(after.intakes[0].done,false);assert(after.audit.some(e=>e.action==='account.closed'));assert.deepEqual(await reload.closeAccount(current.accountId),{closed:true,alreadyClosed:true});await assert.rejects(reload.closeAccount('not-an-account'),{status:404});
});
test('privacy closure preserves previously delivered account-service receipt without replay or CRM deletion',async t=>{
 let calls=0;const f=await fixture(t,async()=>{calls++;return {delivered:true,reference:'existing-synthetic-receipt'};});await f.request();const auth=await f.store.verify(f.sent[0].token,password);const session=await f.store.resolveSession(auth.sessionToken);await f.store.deliverVerifiedIntakes();await f.store.closeAccount(session.accountId);await createVowAccounts(f.options).deliverVerifiedIntakes();assert.equal(calls,1);const saved=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));assert.equal(saved.intakes[0].reference,'existing-synthetic-receipt');assert.equal(saved.intakes[0].done,true);
});

for(const closeBeforeRetry of [false,true]) test(`pending portal delivery ${closeBeforeRetry?'stays held after closure':'recovers through active account pipeline'}`,async t=>{
 const outbox=await fs.mkdtemp(path.join(os.tmpdir(),'prime-portal-pending-'));t.after(()=>fs.rm(outbox,{recursive:true,force:true}));
 let time=1000,available=false;const calls={lookup:0,mail:0};
 const env={FUB_API_KEY:'synthetic',SMTP_HOST:'synthetic',SMTP_USER:'synthetic',SMTP_PASS:'synthetic',MAIL_FROM:'synthetic@example.invalid',PRIME_TEST_MODE:'0'};
 const fetcher=async(u)=>{calls.lookup++;if(!available)throw Error('synthetic outage');if(u.includes('/people?'))return Response.json({people:[{id:99}]});if(u.includes('/tasks?'))return Response.json({tasks:[]});return Response.json({id:99,assignedUserId:88},{status:201});};
 const sendMail=async()=>{calls.mail++;if(!available)throw Error('synthetic outage');return {accepted:['info@primebrokerage.ca']};};
 const adapter=createPortalIntake({env,accept:(raw,o)=>acceptLead(raw,{...o,directory:outbox,now:time,fetcher,sendMail})});
 const f=await fixture(t,adapter);await f.request();const auth=await f.store.verify(f.sent[0].token,password);const session=await f.store.resolveSession(auth.sessionToken);
 await f.store.deliverVerifiedIntakes();const before={...calls};available=true;time+=60001;f.advance(60001);
 if(closeBeforeRetry)await f.store.closeAccount(session.accountId);
 await retryPending({env,directory:outbox,now:time,fetcher,sendMail});assert.deepEqual(calls,before,'general retry must not bypass account authority');
 await f.store.deliverVerifiedIntakes();let state=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json')));assert.equal(state.intakes[0].done,!closeBeforeRetry,'only active account retry may finish pending delivery');if(closeBeforeRetry){assert.deepEqual(calls,before);assert(state.intakes[0].heldAt);}
 await f.store.closeAccount(session.accountId);const finished={...calls};time+=60001;f.advance(60001);await f.store.deliverVerifiedIntakes();await retryPending({env,directory:outbox,now:time,fetcher,sendMail});assert.deepEqual(calls,finished);
});

test('closure during CRM lookup prevents later CRM write, email and follow-up',async t=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-closure-inflight-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));
 let began,release;const started=new Promise(r=>began=r),blocked=new Promise(r=>release=r);let writes=0,mail=0;
 const env={FUB_API_KEY:'synthetic',SMTP_HOST:'synthetic',SMTP_USER:'synthetic',SMTP_PASS:'synthetic',MAIL_FROM:'synthetic@example.invalid',PRIME_TEST_MODE:'0'};
 const adapter=createPortalIntake({env,accept:(raw,opts)=>acceptLead(raw,{...opts,directory,fetcher:async(u,o)=>{
  if(u.includes('/people?')){began();await blocked;return Response.json({people:[{id:99}]});}
  writes++;return Response.json({id:99,assignedUserId:88},{status:201});
 },sendMail:async()=>{mail++;return {accepted:['info@primebrokerage.ca']};}})});
 const f=await fixture(t,adapter);await f.request();const auth=await f.store.verify(f.sent[0].token,password);const session=await f.store.resolveSession(auth.sessionToken);
 const delivery=f.store.deliverVerifiedIntakes();await started;await f.store.closeAccount(session.accountId);release();await delivery;
 assert.equal(writes,0);assert.equal(mail,0);const state=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json')));assert(state.intakes[0].heldAt);assert.equal(state.intakes[0].done,false);
});
