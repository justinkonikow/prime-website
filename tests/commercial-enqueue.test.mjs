import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {enqueueCommercialLead} from '../lib/commercial-enqueue.mjs';import {withCommercialOperation} from '../lib/commercial-operation-lock.mjs';
const env={COMMERCIAL_ENQUEUE_EXCLUSIVE_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid'};
test('20 inquiries enqueue durably while delivery lock held; duplicate race shares receipt',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-enqueue-'));
 try{await withCommercialOperation(directory,async()=>{
  const opts={env,directory};const results=await Promise.all(Array.from({length:20},(_,i)=>enqueueCommercialLead({name:'Synthetic '+i,email:`test${i}@example.invalid`,consent:true},opts)));
  assert(results.every(r=>r.status===202));assert.equal(new Set(results.map(r=>r.body.reference)).size,20);
  const dup=await Promise.all(Array.from({length:10},()=>enqueueCommercialLead({name:'Synthetic 0',email:'test0@example.invalid',consent:true},opts)));assert(dup.every(r=>r.body.reference===results[0].body.reference));
  const files=(await fs.readdir(directory)).filter(f=>f.endsWith('.json'));assert.equal(files.length,20);for(const f of files)assert.equal(JSON.parse(await fs.readFile(path.join(directory,f),'utf8')).delivered,false);
 });}finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('malformed and inconsistent saved receipts never return success',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-invalid-receipt-'));const lead={name:'Synthetic',email:'test@example.invalid',consent:true};
 try{
  await enqueueCommercialLead(lead,{env,directory});const file=(await fs.readdir(directory)).find(n=>n.endsWith('.json'));const original=JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));
  for(const bad of [{id:original.id,delivered:true},{...original,delivered:true},{...original,id:'invalid'},{...original,createdAt:null},{...original,testOnly:true}]){
   await fs.writeFile(path.join(directory,file),JSON.stringify(bad));await assert.rejects(enqueueCommercialLead(lead,{env,directory}),/review/);
  }
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('orphan PII candidates are counted, block enqueue and remain untouched for reconciliation',async()=>{
 const {inspectCommercialEnqueue}=await import('../lib/commercial-enqueue.mjs');const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-orphan-'));
 try{
  const file=path.join(directory,'.commercial-enqueue-mock.tmp');await fs.writeFile(file,'synthetic-private-content');
  assert.deepEqual(await inspectCommercialEnqueue(directory),{records:0,orphanCandidates:1});
  await assert.rejects(enqueueCommercialLead({name:'Mock',email:'mock@example.invalid',consent:true},{env,directory}),/reconciliation/);
  assert.equal(await fs.readFile(file,'utf8'),'synthetic-private-content');
  await assert.rejects(enqueueCommercialLead({}, {env:{},directory}),/Exclusive/);
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('completed receipts reject zero, negative and unsafe provider IDs',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-id-validation-'));const lead={name:'Synthetic',email:'test@example.invalid',consent:true};
 try{
  await enqueueCommercialLead(lead,{env,directory});const file=path.join(directory,(await fs.readdir(directory)).find(n=>n.endsWith('.json')));const original=JSON.parse(await fs.readFile(file,'utf8'));
  for(const channel of ['crm','followup'])for(const id of [0,-1,Number.MAX_SAFE_INTEGER+1]){
   const record={...original,delivered:true,channels:{crm:{done:true,acceptedAt:1,personId:11},email:{done:true,acceptedAt:1},followup:{done:true,acceptedAt:1,taskId:12}}};
   record.channels[channel][channel==='crm'?'personId':'taskId']=id;await fs.writeFile(file,JSON.stringify(record));await assert.rejects(enqueueCommercialLead(lead,{env,directory}),/review/);
  }
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('hard exit before/after publication leaves inventoried data and never a false retry receipt',async()=>{
 const {spawnSync}=await import('node:child_process');const {inspectCommercialEnqueue}=await import('../lib/commercial-enqueue.mjs');
 for(const stage of ['before','after']){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-enqueue-crash-'));
  try{
   const moduleUrl=new URL('../lib/commercial-enqueue.mjs',import.meta.url).href;
   const lead={name:'Synthetic Crash',email:'crash@example.invalid',consent:true};
   const code=`import fs from 'node:fs/promises';import {enqueueCommercialLead} from ${JSON.stringify(moduleUrl)};const link=fs.link;fs.link=async(...args)=>{if(${JSON.stringify(stage)}==='after')await link(...args);process.exit(74)};await enqueueCommercialLead(${JSON.stringify(lead)},${JSON.stringify({env,directory})});`;
   const child=spawnSync(process.execPath,['--input-type=module','-e',code],{timeout:10000,encoding:'utf8'});assert.equal(child.status,74,child.stderr);
   assert.deepEqual(await inspectCommercialEnqueue(directory),{records:stage==='after'?1:0,orphanCandidates:1});
   // Test-only reconciliation of stale lock: the hidden data remains, so enqueue must still refuse.
   await fs.unlink(path.join(directory,'.commercial-enqueue.lock'));
   await assert.rejects(enqueueCommercialLead(lead,{env,directory}),/reconciliation/);
  }finally{await fs.rm(directory,{recursive:true,force:true});}
 }
});
