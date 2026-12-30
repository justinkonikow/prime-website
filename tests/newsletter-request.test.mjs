import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {acceptLead,retryPending,queueSummary,validateLead} from '../lib/leads.mjs';
import {MAIN_AUDIENCE,DEALS_INTEREST,DEALS_COPY} from '../lib/newsletter-request.mjs';

const lead={name:'Owner controlled test',email:'jkonikow@gmail.com',kind:'info',listingId:'LOCAL-ONLY',sourcePage:'/listing/local-only',consent:true};
const env={FUB_API_KEY:'local-mock',SMTP_HOST:'local.invalid',SMTP_USER:'local-mock',SMTP_PASS:'local-mock',MAIL_FROM:'website@primebrokerage.ca'};
async function scenario(fn){
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-optin-'));
 const sent=[],mail=[],tasks=[];
 const opts={directory,env,now:Date.parse('2026-11-19T14:00:00Z'),
  fetcher:async(url,options={})=>{
   assert.match(url,/^https:\/\/api\.followupboss\.com\/v1\//,'no Mailchimp or other network route');
   if(url.includes('/people?'))return Response.json({people:[{id:49429,assignedTo:'Existing owner'}]});
   if(url.endsWith('/events')){const event=JSON.parse(options.body);sent.push(event);return Response.json({id:49429,assignedUserId:9,assignedTo:'Existing owner'},{status:201});}
   if(url.includes('/tasks?'))return Response.json({tasks:[]});
   if(url.endsWith('/tasks')){tasks.push(JSON.parse(options.body));return Response.json({id:707});}
   throw Error('Unexpected request');
  },sendMail:async m=>{mail.push(m);const to=String(typeof m.to==='object'?m.to.address:m.to||'');return {accepted:[to],messageId:m.messageId};}};
 const read=async()=>JSON.parse(await fs.readFile(path.join(directory,(await fs.readdir(directory)).find(f=>f.endsWith('.json'))),'utf8'));
 try{await fn({opts,sent,mail,tasks,read});}finally{await fs.rm(directory,{recursive:true});}
}

test('unchecked or omitted choice delivers the enquiry with no newsletter request',async()=>scenario(async({opts,sent,mail,read})=>{
 const r=await acceptLead({...lead,dealsOptIn:false},opts);assert.equal(r.status,200);assert.deepEqual(r.body.newsletter,{state:'not_requested'});
 assert.equal((await read()).newsletterRequest,undefined);assert.equal(sent.length,1);assert.equal(mail.length,2);assert.equal(sent[0].person.id,49429);
 assert.equal(sent[0].person.assignedTo,undefined);assert.equal(sent[0].person.assignedUserId,undefined);assert.match(sent[0].message,/Marketing subscription: not requested/);
}));

test('affirmative Deals records only the exact topic and server receipt, never confirmed',async()=>scenario(async({opts,sent,read})=>{
 const r=await acceptLead({...lead,dealsOptIn:true,receiptId:'forged',requestedAt:'forged',audienceId:'wrong'},opts);const e=await read(),n=e.newsletterRequest;
 assert.equal(r.status,200);assert.equal(r.body.newsletter.state,'requested_not_confirmed');assert.equal(n.audienceId,MAIN_AUDIENCE);
 assert.deepEqual(n.interests,{[DEALS_INTEREST]:true});assert.equal(n.receiptId,r.body.reference);assert.notEqual(n.receiptId,'forged');
 assert.equal(n.requestedAt,new Date(opts.now).toISOString());assert.equal(n.sourcePage,lead.sourcePage);assert.equal(n.selection.copy,DEALS_COPY);assert.equal(n.selection.emailPermission,true);
 assert.equal(n.deliveryHeld,true);assert.equal(n.testOnly,false);assert.match(sent[0].message,/Deals of the Week only; request recorded, subscription not confirmed/);
 assert.equal(sent[0].person.tags.some(t=>/newsletter|insiders/i.test(t)),false);
}));

test('concurrent duplicate checked submissions share one receipt/request and delivery',async()=>scenario(async({opts,sent,mail,tasks,read})=>{
 const results=await Promise.all(Array.from({length:8},()=>acceptLead({...lead,dealsOptIn:true},opts)));
 assert.equal(new Set(results.map(r=>r.body.reference)).size,1);assert.equal(new Set(results.map(r=>r.body.newsletter.requestId)).size,1);
 assert.equal(sent.length,1);assert.equal(mail.length,2);assert.equal(tasks.length,1);assert.equal((await read()).newsletterRequest.state,'requested_not_confirmed');
}));

test('adding Deals on a repeated enquiry does not repeat CRM/email or replace old evidence',async()=>scenario(async({opts,sent,mail,read})=>{
 const a=await acceptLead(lead,opts);const originalEvent=structuredClone(sent[0]);const b=await acceptLead({...lead,dealsOptIn:true},{...opts,now:opts.now+1000});
 assert.equal(a.body.reference,b.body.reference);assert.equal(b.body.duplicate,true);assert.equal(b.body.newsletter.state,'requested_not_confirmed');
 assert.equal(sent.length,1);assert.equal(mail.length,2);assert.deepEqual(sent[0],originalEvent);assert.equal((await read()).newsletterRequest.requestedAt,new Date(opts.now+1000).toISOString());
}));

test('unchecked repeat is not an unsubscribe and cannot erase earlier request evidence',async()=>scenario(async({opts,read,sent})=>{
 const a=await acceptLead({...lead,dealsOptIn:true},opts);const b=await acceptLead({...lead,dealsOptIn:false},{...opts,now:opts.now+1000});
 assert.equal(b.body.reference,a.body.reference);assert.equal(b.body.newsletter.requestId,a.body.newsletter.requestId);assert.equal(sent.length,1);assert.equal((await read()).newsletterRequest.deliveryHeld,true);
}));

test('strings, generic inquiry consent and account service never imply newsletter consent',()=>{
 for(const dealsOptIn of [undefined,false,'true','on',1])assert.equal(validateLead({...lead,dealsOptIn}).newsletterSelection,undefined);
 assert.equal(validateLead({...lead,dealsOptIn:true,kind:'recruiting'}).newsletterSelection,undefined);
 assert.equal(validateLead({...lead,dealsOptIn:true,kind:'portal'},{allowPortal:true}).newsletterSelection,undefined);
});

test('newsletter request does not change enquiry outage/retry state or claim delivery',async()=>scenario(async({opts,read,mail})=>{
 const r=await acceptLead({...lead,dealsOptIn:true},{...opts,fetcher:async()=>new Response(null,{status:503})});
 assert.equal(r.status,202);assert.equal(r.body.queued,true);assert.equal(mail.length,2);assert.equal(r.body.newsletter.state,'requested_not_confirmed');
 assert.equal((await read()).channels.crm.done,false);assert.equal((await read()).newsletterRequest.deliveryHeld,true);
}));

test('unresolved request survives inquiry redaction and retention without triggering signup',async()=>scenario(async({opts,read})=>{
 const a=await acceptLead({...lead,dealsOptIn:true},opts);await retryPending({...opts,env:{},now:opts.now+31*86400000});const e=await read();
 assert.equal(e.lead,undefined);assert.equal(e.newsletterRequest.receiptId,a.body.reference);assert.equal(e.newsletterRequest.email,lead.email);
 assert.equal(e.newsletterRequest.state,'requested_not_confirmed');assert.deepEqual(await queueSummary(opts.directory),{pending:0,needsReview:0,corrupt:0,newsletterRequestsPending:1});
}));

test('test-mode requests remain explicitly test-only and never call a delivery provider',async()=>scenario(async({opts,read})=>{
 const r=await acceptLead({...lead,dealsOptIn:true},{...opts,env:{PRIME_TEST_MODE:'1'},fetcher:()=>{throw Error('no network');},sendMail:()=>{throw Error('no email');}});
 assert.equal(r.body.testOnly,true);assert.equal((await read()).newsletterRequest.testOnly,true);assert.deepEqual(await queueSummary(opts.directory),{pending:0,needsReview:0,corrupt:0});
}));

test('a fresh process reuses the durable request without re-delivering the enquiry',async()=>scenario(async({opts,read})=>{
 const {execFile}=await import('node:child_process');const {promisify}=await import('node:util');const run=promisify(execFile);
 const a=await acceptLead({...lead,dealsOptIn:true},opts);
 const script=`import {acceptLead} from ${JSON.stringify(new URL('../lib/leads.mjs',import.meta.url).href)};const deny=()=>{throw Error('No provider replay permitted');};const result=await acceptLead(${JSON.stringify({...lead,dealsOptIn:true})},{env:${JSON.stringify(env)},directory:${JSON.stringify(opts.directory)},now:${opts.now+1000},fetcher:deny,sendMail:deny});console.log(JSON.stringify(result));`;
 const {stdout}=await run(process.execPath,['--input-type=module','-e',script]);const b=JSON.parse(stdout);
 assert.equal(b.body.duplicate,true);assert.equal(b.body.reference,a.body.reference);assert.equal(b.body.newsletter.requestId,a.body.newsletter.requestId);
 assert.equal((await read()).channels.crm.attempts,1);
}));

test('a later unchecked enquiry preserves the earlier held request and original receipt',async()=>scenario(async({opts,sent,mail})=>{
 const a=await acceptLead({...lead,dealsOptIn:true},opts);
 const before=JSON.parse(await fs.readFile(path.join(opts.directory,(await fs.readdir(opts.directory))[0]),'utf8'));
 const b=await acceptLead({...lead,dealsOptIn:false},{...opts,now:opts.now+300001});
 assert.notEqual(b.body.reference,a.body.reference);assert.equal(b.body.newsletter.state,'not_requested');
 const files=(await fs.readdir(opts.directory)).filter(f=>f.endsWith('.json'));
 assert.equal(files.length,2);
 const history=JSON.parse(await fs.readFile(path.join(opts.directory,`history-${a.body.reference}.json`),'utf8'));
 assert.deepEqual(history,before);assert.equal(history.newsletterRequest.deliveryHeld,true);
 assert.equal(sent.length,2);assert.equal(mail.length,4);
 assert.match(mail[0].text,/Separate optional Deals request recorded; subscription not confirmed/);
 assert.match(mail[2].text,/No newsletter subscription requested/);
 await retryPending({...opts,env:{},now:opts.now+31*86400000});
 assert.deepEqual(await queueSummary(opts.directory),{pending:0,needsReview:0,corrupt:0,newsletterRequestsPending:1});
}));

test('redacted earlier request survives a subsequent enquiry with the same fingerprint',async()=>scenario(async({opts})=>{
 const a=await acceptLead({...lead,dealsOptIn:true},opts);
 await retryPending({...opts,env:{},now:opts.now+300001});
 const b=await acceptLead(lead,{...opts,now:opts.now+300002});
 assert.notEqual(a.body.reference,b.body.reference);
 const history=JSON.parse(await fs.readFile(path.join(opts.directory,`history-${a.body.reference}.json`),'utf8'));
 assert.equal(history.lead,undefined);assert.equal(history.newsletterRequest.receiptId,a.body.reference);
 assert.equal(history.newsletterRequest.email,lead.email);
}));

test('conflicting saved history stops replacement and preserves both receipts',async()=>scenario(async({opts})=>{
 const a=await acceptLead({...lead,dealsOptIn:true},opts);
 const file=(await fs.readdir(opts.directory))[0];const original=await fs.readFile(path.join(opts.directory,file),'utf8');
 const conflicting=JSON.parse(original);conflicting.newsletterRequest.deliveryHeld=false;
 await fs.writeFile(path.join(opts.directory,`history-${a.body.reference}.json`),JSON.stringify(conflicting));
 await assert.rejects(()=>acceptLead(lead,{...opts,now:opts.now+300001}),/history differs/);
 assert.equal(await fs.readFile(path.join(opts.directory,file),'utf8'),original);
 assert.deepEqual(JSON.parse(await fs.readFile(path.join(opts.directory,`history-${a.body.reference}.json`),'utf8')),conflicting);
}));
