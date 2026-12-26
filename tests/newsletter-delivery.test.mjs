import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {attachNewsletterRequest,explicitDealsSelection,MAIN_AUDIENCE,DEALS_INTEREST} from '../lib/newsletter-request.mjs';
import {deliverNewsletterRequest} from '../lib/newsletter-delivery.mjs';

const timestamp=Date.parse('2026-11-20T20:00:00Z');
async function fixture(t) {
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'newsletter-delivery-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const file=path.join(dir,'receipt.json');
  const entry={id:'owned-fixture',testOnly:false,createdAt:timestamp,delivered:true,
    channels:{crm:{done:true},email:{done:true},followup:{done:true}},
    lead:{email:'jkonikow@gmail.com',sourcePage:'https://primebrokerage.ca/listings/test',
      newsletterSelection:explicitDealsSelection({dealsOptIn:true})}};
  attachNewsletterRequest(entry,timestamp);
  const save=()=>fs.writeFile(file,JSON.stringify(entry));await save();
  const read=async()=>JSON.parse(await fs.readFile(file,'utf8'));
  let writes=0,reads=0;
  const permit=c=>({allowed:true,mode:'owner_acceptance',...c,evidenceId:'current-control-proof',verifiedAt:timestamp,expiresAt:timestamp+60000});
  const options={file,now:()=>timestamp,authorize:async c=>permit(c),
    guardedDeliver:async c=>{writes++;assert.equal((await read()).newsletterRequest.delivery.state,'claimed');
      assert.equal(c.email,entry.newsletterRequest.email);return {outcome:'pending',evidenceId:'guard-and-provider-proof'};},
    readback:async c=>{reads++;return {...c,status:'pending',selected:true,evidenceId:'separate-read-proof'};}};
  return {file,entry,save,read,options,permit,counts:()=>({writes,reads})};
}

test('missing provider/control adapters stay disabled without changing receipt',async t=>{
  const f=await fixture(t),before=await fs.readFile(f.file,'utf8');
  assert.deepEqual(await deliverNewsletterRequest({file:f.file}),{state:'disabled'});
  assert.equal(await fs.readFile(f.file,'utf8'),before);
});
test('pending provider readback is not confirmation, and never replays',async t=>{
  const f=await fixture(t),before=structuredClone(f.entry);
  assert.equal((await deliverNewsletterRequest(f.options)).state,'pending_confirmation');
  assert.equal((await deliverNewsletterRequest(f.options)).state,'pending_confirmation');
  assert.deepEqual(f.counts(),{writes:1,reads:1});
  const after=await f.read();delete after.newsletterRequest.delivery;assert.deepEqual(after,before);
  assert.equal(after.newsletterRequest.state,'requested_not_confirmed');assert.equal(after.newsletterRequest.deliveryHeld,true);
});
test('ten concurrent consumers invoke guarded provider once',async t=>{
  const f=await fixture(t);
  const results=await Promise.all(Array.from({length:10},()=>deliverNewsletterRequest(f.options)));
  assert.ok(results.every(r=>r.state==='pending_confirmation'));assert.deepEqual(f.counts(),{writes:1,reads:1});
});
test('fresh module restart observes persisted terminal receipt',async t=>{
  const f=await fixture(t);await deliverNewsletterRequest(f.options);
  const fresh=await import('../lib/newsletter-delivery.mjs?restart='+Date.now());
  await fresh.deliverNewsletterRequest(f.options);assert.equal(f.counts().writes,1);
});
test('exact owner, consent, audience, topic and receipt bindings required',async t=>{
  const f=await fixture(t),original=structuredClone(f.entry);
  for(const change of [e=>e.testOnly=true,e=>e.newsletterRequest.testOnly=true,
    e=>e.newsletterRequest.email='customer@example.com',e=>e.newsletterRequest.audienceId='other',
    e=>e.newsletterRequest.interests.extra=true,e=>e.newsletterRequest.interests[DEALS_INTEREST]=false,
    e=>e.newsletterRequest.selection.emailPermission=false,e=>e.newsletterRequest.selection.copy='changed',
    e=>e.newsletterRequest.selection.version='changed',e=>e.newsletterRequest.receiptId='other',
    e=>e.newsletterRequest.id='other',e=>e.newsletterRequest.deliveryHeld=false,
    e=>e.newsletterRequest.requestedAt='tomorrow',e=>e.newsletterRequest.requestedAt=new Date(timestamp+1).toISOString()]){
    const e=structuredClone(original);change(e);await fs.writeFile(f.file,JSON.stringify(e));
    assert.equal((await deliverNewsletterRequest(f.options)).state,'ineligible');
  }
  assert.deepEqual(f.counts(),{writes:0,reads:0});
});
test('release permits cannot enable production, expire, omit proof or cross identities',async t=>{
  const f=await fixture(t),before=await fs.readFile(f.file,'utf8');
  for(const patch of [{allowed:false},{mode:'production'},{expiresAt:timestamp},{evidenceId:''},
    {requestId:'other'},{email:'shannongrogan@yahoo.ca'},{audienceId:'other'},{interestId:'other'},
    {verifiedAt:timestamp-60001},{verifiedAt:timestamp+1},{expiresAt:timestamp+60001}]){
    assert.equal((await deliverNewsletterRequest({...f.options,authorize:async c=>({...f.permit(c),...patch})})).state,'release_held');
    assert.equal(await fs.readFile(f.file,'utf8'),before);
  }
  assert.equal(f.counts().writes,0);
});
test('control service failure holds without a claim or write',async t=>{
  const f=await fixture(t);
  assert.equal((await deliverNewsletterRequest({...f.options,authorize:async()=>{throw Error('offline');}})).state,'control_unavailable');
  assert.equal((await f.read()).newsletterRequest.delivery,undefined);assert.equal(f.counts().writes,0);
});
test('guard refusal is terminal and never calls independent provider readback',async t=>{
  const f=await fixture(t);let guards=0;
  const options={...f.options,guardedDeliver:async()=>{guards++;return {outcome:'held',evidenceId:'full-suppression-proof'};}};
  assert.equal((await deliverNewsletterRequest(options)).state,'held');
  assert.equal((await deliverNewsletterRequest(options)).state,'held');
  assert.equal(guards,1);assert.equal(f.counts().reads,0);
});
test('uncertain provider acceptance persists manual hold, strips raw error and never retries',async t=>{
  const f=await fixture(t);let calls=0;
  const options={...f.options,guardedDeliver:async()=>{calls++;throw Error('sensitive provider body');}};
  assert.equal((await deliverNewsletterRequest(options)).state,'manual_review');
  assert.equal((await deliverNewsletterRequest(options)).state,'manual_review');assert.equal(calls,1);
  assert.ok(!(await fs.readFile(f.file,'utf8')).includes('sensitive provider body'));
});
test('surviving durable claim is held after a restart, not sent',async t=>{
  const f=await fixture(t);f.entry.newsletterRequest.delivery={state:'claimed',claimId:'prior-worker'};await f.save();
  assert.equal((await deliverNewsletterRequest(f.options)).state,'manual_review');assert.equal(f.counts().writes,0);
});
test('provider and independent readback must agree on exact status, choice, address and separate proof',async t=>{
  const f=await fixture(t),original=structuredClone(f.entry);
  for(const patch of [{email:'another@example.com'},{audienceId:'other'},{interestId:'other'},
    {selected:false},{status:'subscribed'},{evidenceId:'guard-and-provider-proof'},{evidenceId:''}]){
    await fs.writeFile(f.file,JSON.stringify(original));
    assert.equal((await deliverNewsletterRequest({...f.options,readback:async c=>({...c,status:'pending',selected:true,evidenceId:'fresh-read',...patch})})).state,'manual_review');
  }
});
test('already subscribed topic proof does not claim welcome or touch inquiry evidence',async t=>{
  const f=await fixture(t);
  const out=await deliverNewsletterRequest({...f.options,
    guardedDeliver:async()=>({outcome:'subscribed',evidenceId:'guarded-existing-noop'}),
    readback:async c=>({...c,status:'subscribed',selected:true,evidenceId:'independent-existing-read'})});
  assert.equal(out.state,'existing_subscription_verified');
  const e=await f.read();assert.deepEqual(e.channels,f.entry.channels);assert.equal(e.newsletterRequest.delivery.welcome,undefined);
});
test('permit expiring during durable claim prevents guarded provider call',async t=>{
  const f=await fixture(t);
  const result=await deliverNewsletterRequest({...f.options,
    now:()=>JSON.parse(readFileSync(f.file,'utf8')).newsletterRequest.delivery?timestamp+60001:timestamp});
  assert.equal(result.state,'held');assert.equal(f.counts().writes,0);
  assert.equal((await f.read()).newsletterRequest.delivery.reason,'control_permit_expired_before_delivery');
});
