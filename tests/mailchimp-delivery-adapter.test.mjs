import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {createMailchimpDeliveryAdapter,connectMailchimpNewsletter} from '../lib/mailchimp-delivery-adapter.mjs';
import {attachNewsletterRequest,explicitDealsSelection} from '../lib/newsletter-request.mjs';

async function setup(t){
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mailchimp-adapter-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const old={...process.env};Object.assign(process.env,{MAILCHIMP_API_KEY:'synthetic-us7',MAILCHIMP_REEL_LIST_ID:'664ecea680',
    MAILCHIMP_NEWSLETTER_TOPIC:'Deals of the Week',MAILCHIMP_TOPIC_INTEREST_ID:'d3cd7660ab'});
  t.after(()=>{for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old);});
  const c={email:'jkonikow@gmail.com',audienceId:'664ecea680',interestId:'d3cd7660ab',topic:'Deals of the Week',
    requestId:'test-request',requestedAt:'2026-11-20T19:00:00Z'};
  const holdsPath=path.join(dir,'holds.json');const setHolds=holds=>fs.writeFile(holdsPath,JSON.stringify({schemaVersion:1,holds}));await setHolds([]);
  const m={id:createHash('md5').update(c.email).digest('hex'),email_address:c.email,status:'subscribed',
    interests:{d3cd7660ab:true,insiders:true,farms:false},last_changed:'2026-11-19T19:00:00Z',merge_fields:{FNAME:'Owner'},tags:[]};
  let current=m,guardCalls=0,providerCalls=0;
  const runtime={configuredSuppressionGuard:()=>async()=>{guardCalls++;return {allowed:true,evidenceId:'nine-audience-proof'};},
    addToNewsletter:async(signup,guard)=>{providerCalls++;assert.deepEqual(Object.keys(signup).sort(),['consent','email']);
      return (await guard(signup.email,signup.consent.topic)).allowed;}};
  const adapter=createMailchimpDeliveryAdapter({runtime,holdsPath,fetcher:async()=>current?{ok:true,json:async()=>structuredClone(current)}:{ok:false,status:404}});
  return {c,m,adapter,runtime,holdsPath,setHolds,setMember:v=>current=v,counts:()=>({guardCalls,providerCalls})};
}
test('actual adapter binds exact topic, calls existing guard and independently verifies unchanged owner',async t=>{
  const f=await setup(t);assert.equal((await f.adapter.guardedDeliver(f.c)).outcome,'subscribed');
  const proof=await f.adapter.readback(f.c);assert.equal(proof.status,'subscribed');assert.deepEqual(f.counts(),{guardCalls:1,providerCalls:1});
  await assert.rejects(f.adapter.readback(f.c),/Missing matching/);
});
test('local review hold stops before provider operation',async t=>{
  const f=await setup(t);await f.setHolds([{memberHash:f.m.id,reason:'review'}]);
  assert.equal((await f.adapter.guardedDeliver(f.c)).outcome,'held');assert.equal(f.counts().providerCalls,0);
});
test('missing or malformed local holds fail closed',async t=>{
  const f=await setup(t);await fs.writeFile(f.holdsPath,'{}');await assert.rejects(f.adapter.guardedDeliver(f.c),/ledger/);
  await fs.unlink(f.holdsPath);await assert.rejects(f.adapter.guardedDeliver(f.c));assert.equal(f.counts().providerCalls,0);
});
test('newer removed preference and adverse status stay held',async t=>{
  const f=await setup(t);
  for(const patch of [{status:'unsubscribed'},{status:'pending'},
    {interests:{...f.m.interests,d3cd7660ab:false},last_changed:'2026-11-20T19:00:01Z'}]){
    f.setMember({...f.m,...patch});assert.equal((await f.adapter.guardedDeliver(f.c)).outcome,'held');
  }
  assert.equal(f.counts().providerCalls,0);
});
test('change during full suppression check stops before guarded write',async t=>{
  const f=await setup(t);
  f.runtime.configuredSuppressionGuard=()=>async()=>{f.setMember({...f.m,interests:{...f.m.interests,d3cd7660ab:false}});return {allowed:true,evidenceId:'fresh'};};
  assert.equal((await f.adapter.guardedDeliver(f.c)).outcome,'held');
});
test('independent readback rejects changes to unrelated choices and profile',async t=>{
  const f=await setup(t);
  for(const patch of [{interests:{...f.m.interests,farms:true}},{merge_fields:{FNAME:'Other'}},{status:'unsubscribed'}]){
    f.setMember(f.m);await f.adapter.guardedDeliver(f.c);f.setMember({...f.m,...patch});
    await assert.rejects(f.adapter.readback(f.c),/Protected/);
  }
});
test('missing legacy member cannot invoke creation or restore hidden historical data',async t=>{
  const f=await setup(t);f.setMember(null);
  const result=await f.adapter.guardedDeliver(f.c);
  assert.equal(result.outcome,'held');assert.equal(result.reason,'new_identity_history_not_proven');
  assert.equal(f.counts().providerCalls,0);
  await assert.rejects(f.adapter.readback(f.c),/Missing matching/);
});
test('wrong shared runtime configuration and customer identities cannot make requests',async t=>{
  const f=await setup(t);await assert.rejects(f.adapter.guardedDeliver({...f.c,email:'customer@example.com'}),/mismatch/);
  process.env.MAILCHIMP_NEWSLETTER_TOPIC='PRIME Farms';await assert.rejects(f.adapter.guardedDeliver(f.c),/mismatch/);
  assert.equal(f.counts().providerCalls,0);
});
test('saved request connects through actual adapter and independent readback once without changing CRM evidence',async t=>{
  const f=await setup(t),now=Date.parse(f.c.requestedAt),file=path.join(path.dirname(f.holdsPath),'receipt.json');
  const entry={id:'connected-receipt',testOnly:false,delivered:true,channels:{crm:{done:true,contactId:123},email:{done:true},followup:{done:true}},
    lead:{email:f.c.email,sourcePage:'https://primebrokerage.ca/listing/test',newsletterSelection:explicitDealsSelection({dealsOptIn:true})}};
  attachNewsletterRequest(entry,now);await fs.writeFile(file,JSON.stringify(entry));
  const configuration={runtime:f.runtime,holdsPath:f.holdsPath,fetcher:async()=>({ok:true,json:async()=>structuredClone(f.m)})};
  assert.equal((await connectMailchimpNewsletter(configuration)(file)).state,'disabled');
  const run=connectMailchimpNewsletter({...configuration,now:()=>now,authorize:async c=>({...c,allowed:true,mode:'owner_acceptance',
    evidenceId:'synthetic-current-welcome-proof',verifiedAt:now,expiresAt:now+60000})});
  assert.equal((await run(file)).state,'existing_subscription_verified');
  assert.equal((await run(file)).state,'existing_subscription_verified');assert.equal(f.counts().providerCalls,1);
  const after=JSON.parse(await fs.readFile(file,'utf8'));delete after.newsletterRequest.delivery;assert.deepEqual(after,entry);
});
