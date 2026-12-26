import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {createCommercialDelivery} from '../lib/commercial-delivery.mjs';
const env={COMMERCIAL_RETENTION_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid'};
const lead={name:'Mock Only',email:'mock@example.invalid',consent:true};
test('ambiguous POST or SMTP acceptance is never automatically replayed',async()=>{
 for(const fault of ['timeout','bad-json','missing-id','server-error','smtp']){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-ambiguity-'));let posts=0,mails=0;
  try{
   const adapter=createCommercialDelivery({fetcher:async(url,opts={})=>{
    if(url.includes('/people?'))return Response.json({people:[{id:11}]});
    if(url.includes('/tasks?'))return Response.json({tasks:[]});
    if(opts.method==='POST'){posts++;if(fault==='timeout')throw Error('private timeout');if(fault==='bad-json')return new Response('bad',{status:201});if(fault==='missing-id')return Response.json({},{status:201});if(fault==='server-error')return new Response('',{status:502});return Response.json({id:11,assignedUserId:1},{status:201});}
    throw Error('unexpected mock');
   },sendMail:async()=>{mails++;if(fault==='smtp')throw Error('accepted then timed out');return {accepted:['info@primebrokerage.ca']};}});
   const opts={env,directory,now:1000000};await adapter.accept(lead,opts);const originalPosts=posts,originalMails=mails;
   await adapter.recover({...opts,now:1100000});assert.equal(posts,originalPosts);assert.equal(mails,originalMails);
   const file=(await fs.readdir(directory)).find(f=>f.endsWith('.json'));const saved=JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));
   assert.equal(saved.channels[fault==='smtp'?'email':'crm'].manual,true);
  }finally{await fs.rm(directory,{recursive:true,force:true});}
 }
});

test('unapproved inherited retention cannot run recovery or cleanup',()=>{
 const adapter=createCommercialDelivery({fetcher:()=>{throw Error('must not call')}});
 assert.throws(()=>adapter.recover({env:{},directory:'/never-access'}),/retention review/);
});
test('fresh process recovery does not repeat CRM accepted immediately before hard exit',async()=>{
 const {spawnSync}=await import('node:child_process');
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-crash-'));
 try{
  const moduleUrl=new URL('../lib/commercial-delivery.mjs',import.meta.url).href;
  const code=`import {createCommercialDelivery} from ${JSON.stringify(moduleUrl)};
   const adapter=createCommercialDelivery({fetcher:async(url,opts={})=>{
    if(url.includes('/people?'))return Response.json({people:[{id:11}]});
    if(opts.method==='POST')process.exit(73);
    throw Error('unexpected');
   },sendMail:async()=>({accepted:['info@primebrokerage.ca']})});
   await adapter.accept(${JSON.stringify(lead)},${JSON.stringify({env,directory,now:1000000})});`;
  const child=spawnSync(process.execPath,['--input-type=module','-e',code],{encoding:'utf8',timeout:10000});assert.equal(child.status,73,child.stderr);
  let posts=0;
  const adapter=createCommercialDelivery({fetcher:async(url,opts={})=>{
   if(opts.method==='POST'){posts++;throw Error('must not replay');}
   if(url.includes('/people?'))return Response.json({people:[{id:11}]});
   throw Error('unexpected');
  },sendMail:async()=>({accepted:['info@primebrokerage.ca']})});
  await assert.rejects(adapter.recover({env,directory,now:1100000}),{code:'EEXIST'});assert.equal(posts,0);
  // Synthetic operator reconciliation only: remove this test's stale operation lock, retaining delivery claims.
  await fs.unlink(path.join(directory,'.commercial-operation.lock'));
  // The shared intake now also keeps a per-receipt crash lock. Releasing only
  // the outer operation must not silently replay the uncertain provider call.
  assert.deepEqual(await adapter.recover({env,directory,now:1100000}),{processed:0,corrupt:0,busy:1,manual:1});
  assert.equal(posts,0);
  const receiptLock=(await fs.readdir(directory)).find(f=>f.endsWith('.json.lock'));
  assert.ok(receiptLock);
  // Synthetic reconciliation of this known terminated child only. The durable
  // provider claim below still prevents replay and records manual review.
  await fs.unlink(path.join(directory,receiptLock));
  await adapter.recover({env,directory,now:1100000});assert.equal(posts,0);
  const file=(await fs.readdir(directory)).find(f=>f.endsWith('.json'));const entry=JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));assert.equal(entry.channels.crm.manual,true);
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('claim is exclusive, private, non-PII and blocks reuse without automatic cleanup',async()=>{
 const {claimCommercialDelivery}=await import('../lib/commercial-delivery-claim.mjs');
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-claim-'));
 try{
  const ref='12345678-1234-1234-1234-123456789abc';await claimCommercialDelivery(directory,'email',ref);
  await assert.rejects(claimCommercialDelivery(directory,'email',ref),{code:'EEXIST'});
  const files=await fs.readdir(path.join(directory,'.commercial-claims'));assert.equal(files.length,1);assert(!files[0].includes(ref));
  assert.equal(await fs.readFile(path.join(directory,'.commercial-claims',files[0]),'utf8'),'reconcile-before-replay\n');
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('native fetch cannot replay POST through 307 or 308 redirects',async()=>{
 const http=await import('node:http');
 for(const status of [307,308]){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-redirect-'));let first=0,second=0;
  const server=http.createServer((req,res)=>{if(req.url==='/first'){first++;res.writeHead(status,{location:'/second'});}else{second++;res.writeHead(201);}res.end('{}');});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
   const adapter=createCommercialDelivery({fetcher:async(url,opts={})=>{
    if(opts.method!=='POST')return Response.json({people:[{id:11}]});
    assert.equal(opts.redirect,'error');return fetch(`http://127.0.0.1:${server.address().port}/first`,opts);
   },sendMail:async()=>({accepted:['info@primebrokerage.ca']})});
   await adapter.accept(lead,{env,directory,now:1000000});await adapter.recover({env,directory,now:1100000});assert.equal(first,1);assert.equal(second,0);
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await fs.rm(directory,{recursive:true,force:true});}
 }
});
test('separate process cannot accept while queue operation is held',async()=>{
 const {spawnSync}=await import('node:child_process');const {withCommercialOperation}=await import('../lib/commercial-operation-lock.mjs');
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-multiprocess-'));
 try{await withCommercialOperation(directory,async()=>{
  const moduleUrl=new URL('../lib/commercial-delivery.mjs',import.meta.url).href;
  const code=`import {createCommercialDelivery} from ${JSON.stringify(moduleUrl)};const a=createCommercialDelivery({fetcher:async()=>{process.exit(88)},sendMail:async()=>{process.exit(89)}});try{await a.accept(${JSON.stringify(lead)},${JSON.stringify({env,directory})});process.exit(90)}catch(e){process.exit(e.code==='EEXIST'?0:91)}`;
  const child=spawnSync(process.execPath,['--input-type=module','-e',code],{timeout:10000,encoding:'utf8'});assert.equal(child.status,0,child.stderr);
 });assert.deepEqual(await fs.readdir(directory),[]);}finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('provider acceptance IDs must be positive safe integers; invalid IDs require reconciliation',async()=>{
 for(const id of [0,-1,Number.MAX_SAFE_INTEGER+1]){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-provider-id-'));
  try{
   let posts=0;const adapter=createCommercialDelivery({fetcher:async(url,opts={})=>{
    if(url.includes('/people?'))return Response.json({people:[{id:11}]});
    if(opts.method==='POST'){posts++;return Response.json({id},{status:201});}throw Error('unexpected');
   },sendMail:async()=>({accepted:['info@primebrokerage.ca']})});
   await adapter.accept(lead,{env,directory,now:1000000});await adapter.recover({env,directory,now:1100000});assert.equal(posts,1);
   const file=(await fs.readdir(directory)).find(n=>n.endsWith('.json'));const record=JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));assert.equal(record.channels.crm.manual,true);assert.equal(record.channels.crm.done,false);
  }finally{await fs.rm(directory,{recursive:true,force:true});}
 }
});
