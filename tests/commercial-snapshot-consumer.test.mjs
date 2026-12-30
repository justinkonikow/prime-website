import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {enqueueCommercialLead} from '../lib/commercial-enqueue.mjs';import {consumeCommercialSnapshot} from '../lib/commercial-snapshot-consumer.mjs';import {coordinateCommercialRecovery} from '../lib/commercial-recovery-coordinator.mjs';
const env={COMMERCIAL_SNAPSHOT_REVIEWED:'1',COMMERCIAL_ENQUEUE_EXCLUSIVE_APPROVED:'1',COMMERCIAL_RETENTION_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid'};
test('snapshot delivery under coordinator does not deadlock, repeat accepted channels or delete old records',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-consumer-'));let posts=0,mails=0,taskName;
 const fetcher=async(url,o={})=>{if(url.includes('/people?'))return Response.json({people:[{id:11}]});if(url.includes('/tasks?'))return Response.json({tasks:[]});if(url.endsWith('/tasks/12'))return Response.json({id:12,personId:11,assignedUserId:1,name:taskName});if(o.method==='POST'){if(url.endsWith('/tasks'))taskName=JSON.parse(o.body).name;posts++;return Response.json({id:url.endsWith('/events')?11:12,assignedUserId:1},{status:201});}throw Error('unexpected')};
 try{
  await enqueueCommercialLead({name:'Synthetic',email:'mock@example.invalid',consent:true},{env,directory,now:1});
  const run=()=>coordinateCommercialRecovery({env,directory,consumeSnapshot:files=>consumeCommercialSnapshot(files,{env,directory,now:40*86400000,fetcher,sendMail:async()=>{mails++;return {accepted:['info@primebrokerage.ca']}}})});
  assert.equal((await run()).processed,1);assert.equal(posts,2);assert.equal(mails,1);await run();assert.equal(posts,2);assert.equal(mails,1);
  const file=(await fs.readdir(directory)).find(n=>n.endsWith('.json'));const entry=JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));assert.equal(entry.delivered,true);assert(entry.lead);
  await assert.rejects(consumeCommercialSnapshot(['../bad'],{env,directory}));
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('ambiguous acceptance stays manual across snapshot scans',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-consumer-uncertain-'));let posts=0;
 try{
  await enqueueCommercialLead({name:'Synthetic',email:'mock@example.invalid',consent:true},{env,directory});
  const files=Object.freeze((await fs.readdir(directory)).filter(n=>n.endsWith('.json')));
  const opts={env,directory,fetcher:async(url,o={})=>{if(url.includes('/people?'))return Response.json({people:[{id:11}]});posts++;throw Error('timeout after acceptance');},sendMail:async()=>({accepted:['info@primebrokerage.ca']})};
  assert.equal((await consumeCommercialSnapshot(files,opts)).manual,1);await consumeCommercialSnapshot(files,opts);assert.equal(posts,1);
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('existing GET task receipt with invalid ID or wrong person cannot complete delivery',async()=>{
 for(const taskPatch of [{id:-1,personId:11},{id:12,personId:999},{id:12,personId:11,assignedUserId:999}]){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-task-receipt-'));
  try{
   const receipt=await enqueueCommercialLead({name:'Synthetic',email:'mock@example.invalid',consent:true},{env,directory});
   const files=Object.freeze((await fs.readdir(directory)).filter(n=>n.endsWith('.json')));
   const opts={env,directory,fetcher:async(url,o={})=>{if(url.includes('/people?'))return Response.json({people:[{id:11}]});if(url.includes('/tasks?'))return Response.json({tasks:[{name:'PRIME website: follow up '+receipt.body.reference,...taskPatch}]});if(o.method==='POST')return Response.json({id:11,assignedUserId:1},{status:201});throw Error('unexpected');},sendMail:async()=>({accepted:['info@primebrokerage.ca']})};
   assert.equal((await consumeCommercialSnapshot(files,opts)).manual,1);const saved=JSON.parse(await fs.readFile(path.join(directory,files[0]),'utf8'));assert.equal(saved.delivered,false);assert.equal(saved.channels.followup.done,false);
  }finally{await fs.rm(directory,{recursive:true,force:true});}
 }
});
test('partial or completed saved records without receipts fail before any provider access',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-missing-receipt-'));
 try{
  await enqueueCommercialLead({name:'Synthetic',email:'mock@example.invalid',consent:true},{env,directory});const files=Object.freeze((await fs.readdir(directory)).filter(n=>n.endsWith('.json')));const file=path.join(directory,files[0]);const original=JSON.parse(await fs.readFile(file,'utf8'));
  for(const completed of [false,true]){const record=structuredClone(original);record.channels.crm.done=true;if(completed){record.channels.email.done=true;record.channels.followup.done=true;record.delivered=true;}await fs.writeFile(file,JSON.stringify(record));await assert.rejects(consumeCommercialSnapshot(files,{env,directory,fetcher:()=>assert.fail('must not access provider'),sendMail:()=>assert.fail('must not send')}));}
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('conflicting POST contact/task identities require manual reconciliation',async()=>{
 for(const kind of ['crm-person','crm-owner','task-person','task-owner']){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-post-identity-'));
  try{
   await enqueueCommercialLead({name:'Synthetic',email:'mock@example.invalid',consent:true},{env,directory});const files=Object.freeze((await fs.readdir(directory)).filter(n=>n.endsWith('.json')));
   const fetcher=async(url,o={})=>{
    if(url.includes('/people?'))return Response.json({people:[{id:11,assignedUserId:1}]});
    if(url.includes('/tasks?'))return Response.json({tasks:[]});
    if(url.endsWith('/events'))return Response.json({id:kind==='crm-person'?999:11,assignedUserId:kind==='crm-owner'?9:1},{status:201});
    if(url.endsWith('/tasks'))return Response.json({id:12,personId:kind==='task-person'?999:11,assignedUserId:kind==='task-owner'?9:1},{status:201});throw Error('unexpected');
   };
   const result=await consumeCommercialSnapshot(files,{env,directory,fetcher,sendMail:async()=>({accepted:['info@primebrokerage.ca']})});assert.equal(result.manual,1);
   const record=JSON.parse(await fs.readFile(path.join(directory,files[0]),'utf8'));assert.equal(record.delivered,false);assert.equal(record.channels[kind.startsWith('crm')?'crm':'followup'].manual,true);
  }finally{await fs.rm(directory,{recursive:true,force:true});}
 }
});

test('task ID alone is not completion; incomplete and failed read-backs retain claims without replay',async()=>{
 for(const fault of ['id-only','wrong-id','wrong-person','missing-owner','wrong-owner','wrong-name','timeout','404']){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-readback-'));let taskPosts=0,gets=0,taskName;
  try{
   await enqueueCommercialLead({name:'Synthetic',email:'mock@example.invalid',consent:true},{env,directory});
   const files=Object.freeze((await fs.readdir(directory)).filter(n=>n.endsWith('.json')));
   const fetcher=async(url,o={})=>{
    if(url.includes('/people?'))return Response.json({people:[{id:11}]});
    if(url.includes('/tasks?'))return Response.json({tasks:[]});
    if(url.endsWith('/events'))return Response.json({id:11,assignedUserId:1},{status:201});
    if(url.endsWith('/tasks') && o.method==='POST'){taskPosts++;taskName=JSON.parse(o.body).name;return Response.json({id:12},{status:201});}
    if(url.endsWith('/tasks/12')){
     gets++;if(fault==='timeout')throw Error('synthetic timeout');if(fault==='404')return Response.json({}, {status:404});
     const t={id:12,personId:11,assignedUserId:1,name:taskName};
     if(fault==='id-only')return Response.json({id:12});
     if(fault==='wrong-id')t.id=13;if(fault==='wrong-person')t.personId=99;if(fault==='missing-owner')delete t.assignedUserId;if(fault==='wrong-owner')t.assignedUserId=99;if(fault==='wrong-name')t.name='other';return Response.json(t);
    }
    throw Error('unexpected synthetic transport');
   };
   const options={env,directory,fetcher,sendMail:async()=>({accepted:['info@primebrokerage.ca']})};
   assert.equal((await consumeCommercialSnapshot(files,options)).manual,1);
   const saved=JSON.parse(await fs.readFile(path.join(directory,files[0]),'utf8'));
   assert.equal(saved.channels.followup.taskId,12);assert.equal(saved.channels.followup.done,false);assert.equal(saved.delivered,false);
   const claims=await fs.readdir(path.join(directory,'.commercial-claims'));assert.equal(claims.length,3);
   await consumeCommercialSnapshot(files,{...options,now:Date.now()+3600000});
   assert.equal(taskPosts,1);assert.equal(gets,1);assert.deepEqual(await fs.readdir(path.join(directory,'.commercial-claims')),claims);
  }finally{await fs.rm(directory,{recursive:true,force:true});}
 }
});

test('hard exit after persisted task ID resumes by exact GET only, with durable claim retained',async()=>{
 const {spawnSync}=await import('node:child_process');
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-task-crash-'));
 try{
  const receipt=await enqueueCommercialLead({name:'Synthetic',email:'mock@example.invalid',consent:true},{env,directory});
  const consumerUrl=new URL('../lib/commercial-snapshot-consumer.mjs',import.meta.url).href;
  const coordinatorUrl=new URL('../lib/commercial-recovery-coordinator.mjs',import.meta.url).href;
  const code=`import {consumeCommercialSnapshot} from ${JSON.stringify(consumerUrl)};
   import {coordinateCommercialRecovery} from ${JSON.stringify(coordinatorUrl)};
   const directory=${JSON.stringify(directory)},env=${JSON.stringify(env)};
   const fetcher=async(url,o={})=>{
    if(url.includes('/people?'))return Response.json({people:[{id:11}]});
    if(url.includes('/tasks?'))return Response.json({tasks:[]});
    if(url.endsWith('/events'))return Response.json({id:11,assignedUserId:1},{status:201});
    if(url.endsWith('/tasks'))return Response.json({id:12},{status:201});
    if(url.endsWith('/tasks/12'))process.exit(74);throw Error('unexpected');
   };
   await coordinateCommercialRecovery({env,directory,consumeSnapshot:files=>consumeCommercialSnapshot(files,{env,directory,fetcher,sendMail:async()=>({accepted:['info@primebrokerage.ca']})})});`;
  const child=spawnSync(process.execPath,['--input-type=module','-e',code],{timeout:10000,encoding:'utf8'});assert.equal(child.status,74,child.stderr);
  const file=(await fs.readdir(directory)).find(n=>n.endsWith('.json'));
  const before=JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));assert.equal(before.channels.followup.taskId,12);assert.equal(before.channels.followup.done,false);
  const claims=await fs.readdir(path.join(directory,'.commercial-claims'));assert.equal(claims.length,3);
  let calls=[];
  const run=()=>coordinateCommercialRecovery({env,directory,consumeSnapshot:files=>consumeCommercialSnapshot(files,{env,directory,fetcher:async(url,o={})=>{calls.push([url,o.method||'GET']);return Response.json({id:12,personId:11,assignedUserId:1,name:'PRIME website: follow up '+receipt.body.reference});},sendMail:async()=>{throw Error('must not send again');}})});
  await assert.rejects(run(),{code:'EEXIST'});assert.deepEqual(calls,[]);
  // Reconcile only this synthetic fixture lock. Production locks/claims are never removed.
  await fs.unlink(path.join(directory,'.commercial-operation.lock'));
  await run();assert.deepEqual(calls,[['https://api.followupboss.com/v1/tasks/12','GET']]);
  const after=JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));assert.equal(after.delivered,true);assert.equal(after.channels.followup.done,true);
  assert.deepEqual(await fs.readdir(path.join(directory,'.commercial-claims')),claims);
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
