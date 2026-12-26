import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createVowAccounts } from '../lib/vow-accounts.mjs';
import { createVowClient } from '../lib/vow-client.mjs';
import { createPortalHandler, configuredPortal, portalCookie, createVerificationSender } from '../lib/vow-http.mjs';

async function serve(t, factory) {
  const server = http.createServer(async (req,res) => {if (!await factory()(req,res,new URL(req.url,'http://localhost'))) {res.writeHead(404);res.end();}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  return 'http://127.0.0.1:'+server.address().port;
}
test('default runtime exposes disabled status and cannot register or retrieve sold records',async t => {
  const handler = configuredPortal({});
  const origin = await serve(t,()=>handler);
  const response = await fetch(origin+'/api/portal/status');
  assert.deepEqual(await response.json(),{enabled:false,signedIn:false,role:null,soldAccess:false});
  for(const [route,method] of [['register','POST'],['login','POST'],['sold','GET']]) {
    const r = await fetch(origin+'/api/portal/'+route,{method});
    assert.equal(r.status,503);
    assert.equal(r.headers.get('cache-control'),'no-store');
    assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');
  }
});
test('HTTP verification sets an opaque cookie, resolves server state, gates sold permission and persists logout',async t => {
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-portal-http-'));
  t.after(()=>fs.rm(directory,{recursive:true,force:true}));
  const mail=[];
  const accounts=createVowAccounts({directory,termsVersion:'synthetic-terms',termsDigest:'eb69df2704f1ad11fb3e42f7386cf060966c7d5ce13f1426cb6d3fde0ebac960',privacyVersion:'synthetic-privacy',sendVerification:async m=>mail.push(m)});
  let calls=0;
  const soldClient=createVowClient({enabled:true,resolveSession:req=>accounts.resolveSession(portalCookie(req)),fetchImpl:async()=>{calls++;throw Error('must not fetch');}});
  let handler;
  const origin=await serve(t,()=>handler);
  handler=createPortalHandler({enabled:true,origin,accounts,soldClient,termsText:"Synthetic nonbinding test terms only"});
  const post=(route,data,cookie)=>fetch(origin+'/api/portal/'+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)});
  const registration={name:'Synthetic HTTP Test',email:'synthetic@example.invalid',password:'SYNTHETIC-test-password-2026',termsAccepted:true,privacyAccepted:true,bonaFideInterest:true,consumerAttestation:true,relationshipAcknowledged:true};
  const viewed=await post('terms',{});assert.equal(viewed.status,200);registration.termsReceipt=(await viewed.json()).receipt;
  assert.equal((await post('register',registration)).status,202);
  assert.equal(mail.length,1);
  assert.equal((await fetch(origin+'/api/portal/verify?token='+mail[0].token)).status,405);
  const verification=await post('verify',{token:mail[0].token,password:'SYNTHETIC-test-password-2026'});
  assert.equal(verification.status,200);
  assert.deepEqual(await verification.json(),{verified:true});
  const cookie=verification.headers.get('set-cookie');
  assert(cookie.includes('HttpOnly; SameSite=Lax; Max-Age='));
  const header=cookie.split(';')[0];
  const state=await fetch(origin+'/api/portal/status',{headers:{Cookie:header}});
  assert.deepEqual(await state.json(),{enabled:true,signedIn:true,role:'client',soldAccess:false});
  assert.equal((await fetch(origin+'/api/portal/sold?city=Test',{headers:{Cookie:header}})).status,403);
  assert.equal(calls,0);
  assert.equal((await post('verify',{token:mail[0].token,password:'SYNTHETIC-test-password-2026'})).status,401);
  const logout=await post('logout',{},header);
  assert.equal(logout.status,200);
  assert(logout.headers.get('set-cookie').includes('Max-Age=0'));
  assert.equal((await (await fetch(origin+'/api/portal/status',{headers:{Cookie:header}})).json()).signedIn,false);
  assert.equal((await post('login',{email:registration.email,password:'SYNTHETIC-wrong-password'})).status,401);
  const signedIn=await post('login',{email:registration.email,password:'SYNTHETIC-test-password-2026'});
  assert.equal(signedIn.status,200);
  assert.deepEqual(await signedIn.json(),{signedIn:true});
  const loginCookie=signedIn.headers.get('set-cookie').split(';')[0];
  assert.equal((await (await fetch(origin+'/api/portal/status',{headers:{Cookie:loginCookie}})).json()).signedIn,true);
});
test('cross-origin, missing-origin and oversized requests cannot generate verification emails',async t => {
  let calls=0;
  const accounts={requestVerification:async()=>{calls++;},resolveSession:async()=>null};
  let handler;
  const origin=await serve(t,()=>handler);
  handler=createPortalHandler({enabled:true,origin,accounts});
  for(const badOrigin of [undefined,'https://other.invalid']) {
    const r=await fetch(origin+'/api/portal/register',{method:'POST',headers:badOrigin?{Origin:badOrigin}:{},body:'{}'});
    assert.equal(r.status,403);
  }
  const large=await fetch(origin+'/api/portal/register',{method:'POST',headers:{Origin:origin},body:JSON.stringify({large:'x'.repeat(8001)})});
  assert.equal(large.status,413);
  assert.equal(calls,0);
  assert.equal(portalCookie({headers:{cookie:'prime_portal_session=a; prime_portal_session=b'}}),null);
});
test('verification email uses configured HTTPS destination and fragment token without listing or marketing content',async()=>{
  const mail=[];
  const send=createVerificationSender({origin:'https://portal.example.invalid',env:{MAIL_FROM:'synthetic@example.invalid'},transport:{sendMail:async m=>mail.push(m)}});
  await send({email:'recipient@example.invalid',token:'synthetic-token',termsVersion:'qa-terms-2',privacyVersion:'qa-privacy-3'});
  const link=new URL(mail[0].text.match(/https:\/\/[^\s]+/)[0]);
  assert.equal(link.origin,'https://portal.example.invalid');
  assert.equal(link.pathname,'/account');
  assert.equal(link.search,'');
  assert.equal(link.hash,'#verify=synthetic-token');
  assert(mail[0].text.includes('does not subscribe you to marketing'));
  assert(mail[0].text.includes('qa-terms-2'));
  assert(mail[0].text.includes('qa-privacy-3'));
  assert.throws(()=>createVerificationSender({origin:'http://portal.example.invalid',env:{MAIL_FROM:'synthetic@example.invalid'}}));
});
test('HTTP verification dispatches only acknowledged verified account intake and exposes recovery to the host loop',async t=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-portal-intake-http-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));
 const mail=[],jobs=[];const accounts=createVowAccounts({directory,termsVersion:'synthetic-terms',termsDigest:'eb69df2704f1ad11fb3e42f7386cf060966c7d5ce13f1426cb6d3fde0ebac960',privacyVersion:'synthetic-privacy',sendVerification:async m=>mail.push(m),deliverVerifiedAccount:async job=>{jobs.push(job);return {delivered:true,reference:'synthetic-http-intake'};}});
 let handler;const origin=await serve(t,()=>handler);handler=createPortalHandler({enabled:true,origin,accounts,termsText:'Synthetic nonbinding test terms only',documents:{termsUrl:'/terms',privacyUrl:'/privacy',serviceIntakeRequired:true}});
 const post=(route,data)=>fetch(origin+'/api/portal/'+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)});
 const registration={name:'Synthetic HTTP Intake',email:'synthetic@example.invalid',password:'SYNTHETIC-http-password-2026',termsAccepted:true,privacyAccepted:true,bonaFideInterest:true,consumerAttestation:true,relationshipAcknowledged:true};
 registration.termsReceipt=(await (await post('terms',{})).json()).receipt;
 assert.equal((await post('register',registration)).status,400);assert.equal(mail.length,0);
 assert.equal((await post('register',{...registration,portalServiceAcknowledged:true})).status,202);assert.equal(mail.length,1);assert.equal(jobs.length,0);
 assert.equal((await post('verify',{token:mail[0].token,password:'SYNTHETIC-http-password-2026'})).status,200);
 await handler.recoverVerifiedIntakes();assert.equal(jobs.length,1);assert.equal(jobs[0].email,registration.email);
 await handler.recoverVerifiedIntakes();assert.equal(jobs.length,1);
});

test('privacy notice route serves exact inert review text only when the portal is enabled',async t=>{
 const notice='SYNTHETIC notice <script>not executed</script> & exact bytes.\n';
 let handler=createPortalHandler({});const origin=await serve(t,()=>handler);
 assert.equal((await fetch(origin+'/api/portal/privacy')).status,503);
 handler=createPortalHandler({enabled:true,origin,accounts:{},privacyText:notice});
 const r=await fetch(origin+'/api/portal/privacy');assert.equal(r.status,200);assert.equal(await r.text(),notice);assert.match(r.headers.get('content-type'),/text\/plain/);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('x-content-type-options'),'nosniff');
 assert.equal((await fetch(origin+'/api/portal/privacy',{method:'POST'})).status,405);
 handler=createPortalHandler({enabled:true,origin,accounts:{}});assert.equal((await fetch(origin+'/api/portal/privacy')).status,503);
});

test('consumer HTTP sold search preserves dates, category and comparable filters through the adapter boundary',async t=>{
 let criteria;const handler=createPortalHandler({enabled:true,accounts:{},origin:'https://synthetic.invalid',soldClient:{searchSold:async(req,value)=>{criteria=value;return {listings:[],hasNext:false};}}});
 const base=await serve(t,()=>handler);const r=await fetch(base+'/api/portal/sold?city=London&soldFrom=2026-09-01&soldTo=2026-09-30&propertyType=Residential%20Freehold&minSoldPrice=400000&maxSoldPrice=600000&minBeds=0&maxBeds=3');assert.equal(r.status,200);
 assert.deepEqual(criteria,{city:'London',page:undefined,limit:undefined,soldFrom:'2026-09-01',soldTo:'2026-09-30',propertyType:'Residential Freehold',minSoldPrice:'400000',maxSoldPrice:'600000',minBeds:'0',maxBeds:'3'});
});
