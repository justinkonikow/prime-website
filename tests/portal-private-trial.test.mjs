import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';import {createHash} from 'node:crypto';
import {createVowAccounts} from '../lib/vow-accounts.mjs';
import {configuredPortal} from '../lib/vow-http.mjs';
import http from 'node:http';
const text='SYNTHETIC NONBINDING PRIVATE TRIAL ONLY';
async function setup(t){const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-trial-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));let token;let deliveries=0;const options={directory,termsVersion:'qa',privacyVersion:'qa',termsDigest:createHash('sha256').update(text).digest('hex'),sendVerification:async m=>token=m.token,deliverVerifiedAccount:async()=>{deliveries++;throw Error('Mock pending');}};return {options,get token(){return token;},get deliveries(){return deliveries;}};}
const input=email=>({name:'Synthetic Trial',email,password:'SYNTHETIC-private-trial-password',termsAccepted:true,privacyAccepted:true,bonaFideInterest:true,consumerAttestation:true,relationshipAcknowledged:true,portalServiceAcknowledged:true});
test('private trial admits only explicit participants and removed participants lose old verification/session/login/delivery access',async t=>{
 const f=await setup(t),open=createVowAccounts({...f.options,allowedEmails:[' Participant@Example.Invalid ']});
 const register=async(store,email)=>store.requestVerification({...input(email),termsReceipt:(await store.recordTermsView(text)).receipt});
 await assert.rejects(register(open,'outsider@example.invalid'),{status:403});assert.equal(f.token,undefined);
 await register(open,'participant@example.invalid');const originalToken=f.token;const session=await open.verify(originalToken,'SYNTHETIC-private-trial-password');assert((await open.resolveSession(session.sessionToken)).verified);
 const pending=createVowAccounts({...f.options,allowedEmails:['participant@example.invalid'],now:()=>Date.now()+61000});await register(pending,'participant@example.invalid');const pendingToken=f.token;const before=f.deliveries;
 const removed=createVowAccounts({...f.options,allowedEmails:['other-approved@example.invalid']});
 assert.equal(await removed.resolveSession(session.sessionToken),null);await assert.rejects(removed.login('participant@example.invalid','SYNTHETIC-private-trial-password'),{status:401});await assert.rejects(removed.verify(pendingToken,'SYNTHETIC-private-trial-password'),{status:403});
 assert.deepEqual(await removed.deliverVerifiedIntakes(),{processed:0});assert.equal(f.deliveries,before);
 const state=JSON.parse(await fs.readFile(path.join(f.options.directory,'accounts.json')));assert.equal(state.accounts.length,1);assert(state.challenges.some(c=>c.email==='participant@example.invalid'));assert.equal(state.intakes[0].done,false);
});
test('empty/malformed/oversized trial allowlists fail instead of becoming public registration',async t=>{
 const f=await setup(t);for(const allowedEmails of [[],[''],['bad-address'],Array(21).fill('qa@example.invalid'),'qa@example.invalid'])assert.throws(()=>createVowAccounts({...f.options,allowedEmails}),/participants/);
});
test('configured nonpublic portal requires both explicit trial approval and participants before becoming available',async t=>{
 const f=await setup(t);const termsFile=path.join(f.options.directory,'review-terms.txt');await fs.writeFile(termsFile,text);
 const env={PRIME_PORTAL_ENABLED:'1',PRIME_PUBLIC:'0',PRIME_TEST_MODE:'1',PORTAL_ACCOUNT_SERVICE_LIVE_APPROVED:'1',PORTAL_LEAD_DIRECTORY:path.join(f.options.directory,'portal-leads'),PORTAL_BASE_URL:'https://prototype.example.invalid',PORTAL_DIRECTORY:path.join(f.options.directory,'accounts'),PORTAL_TERMS_VERSION:'qa',PORTAL_PRIVACY_VERSION:'qa',PORTAL_TERMS_FILE:termsFile,PORTAL_TERMS_SHA256:f.options.termsDigest,PORTAL_TERMS_URL:'/terms',PORTAL_PRIVACY_URL:'/api/portal/privacy',PORTAL_PRIVACY_FILE:termsFile,PORTAL_PRIVACY_SHA256:f.options.termsDigest,PORTAL_ACCOUNT_SERVICE_NOTICE_APPROVED:'1',FUB_API_KEY:'synthetic-not-real',SMTP_HOST:'synthetic.invalid',SMTP_USER:'synthetic',SMTP_PASS:'synthetic-not-real',MAIL_FROM:'synthetic@example.invalid'};
 let handler;const server=http.createServer(async(req,res)=>handler(req,res,new URL(req.url,'http://localhost')));await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>{server.close(r);server.closeAllConnections();}));const origin='http://127.0.0.1:'+server.address().port;
 for(const overrides of [{},{PORTAL_PRIVATE_TRIAL_APPROVED:'1'},{PORTAL_TRIAL_EMAILS:'participant@example.invalid'},{PORTAL_PRIVATE_TRIAL_APPROVED:'1',PORTAL_TRIAL_EMAILS:'bad-address'}]){handler=configuredPortal({...env,...overrides});assert.equal((await(await fetch(origin+'/api/portal/status')).json()).enabled,false);}
 handler=configuredPortal({...env,PORTAL_PRIVATE_TRIAL_APPROVED:'1',PORTAL_TRIAL_EMAILS:'participant@example.invalid'});assert.equal((await(await fetch(origin+'/api/portal/status')).json()).enabled,true);
 const r=await fetch(origin+'/api/portal/register',{method:'POST',headers:{Origin:env.PORTAL_BASE_URL,'Content-Type':'application/json'},body:JSON.stringify(input('outsider@example.invalid'))});assert.equal(r.status,403);assert.equal(f.token,undefined);
 for(const overrides of [{PRIME_TEST_MODE:'0'},{PORTAL_ACCOUNT_SERVICE_LIVE_APPROVED:'0'},{PORTAL_LEAD_DIRECTORY:''},{PORTAL_LEAD_DIRECTORY:env.PORTAL_DIRECTORY},{PORTAL_LEAD_DIRECTORY:path.resolve('data/leads')}]){handler=configuredPortal({...env,PORTAL_PRIVATE_TRIAL_APPROVED:'1',PORTAL_TRIAL_EMAILS:'participant@example.invalid',...overrides});assert.equal((await(await fetch(origin+'/api/portal/status')).json()).enabled,false);}
 const valid={...env,PORTAL_PRIVATE_TRIAL_APPROVED:'1',PORTAL_TRIAL_EMAILS:'participant@example.invalid'};
 handler=configuredPortal(valid);
 const notice=await fetch(origin+'/api/portal/privacy');assert.equal(notice.status,200);assert.match(notice.headers.get('content-type'),/text\/plain/);assert.equal(await notice.text(),text);
 const status=await(await fetch(origin+'/api/portal/status')).json();assert.equal(status.documents.privacySha256,f.options.termsDigest);assert.equal(status.documents.privacyVersion,'qa');
 for(const overrides of [{PORTAL_PRIVACY_FILE:''},{PORTAL_PRIVACY_SHA256:'0'.repeat(64)},{PORTAL_PRIVACY_URL:'/prime-privacy-policy'},{PORTAL_PRIVACY_URL:'/api/portal/privacy?version=other'}]){
  handler=configuredPortal({...valid,...overrides});assert.equal((await(await fetch(origin+'/api/portal/status')).json()).enabled,false);assert.equal((await fetch(origin+'/api/portal/privacy')).status,503);
 }
 await fs.writeFile(termsFile,text+' changed');handler=configuredPortal(valid);assert.equal((await(await fetch(origin+'/api/portal/status')).json()).enabled,false);
 assert.equal(env.PRIME_TEST_MODE,'1');
});
