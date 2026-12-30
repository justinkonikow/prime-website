import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {coordinateCommercialRecovery} from '../lib/commercial-recovery-coordinator.mjs';import {enqueueCommercialLead} from '../lib/commercial-enqueue.mjs';import {withCommercialOperation} from '../lib/commercial-operation-lock.mjs';
const env={COMMERCIAL_ENQUEUE_EXCLUSIVE_APPROVED:'1',COMMERCIAL_RETENTION_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid'};
const lead=i=>({name:'Synthetic '+i,email:`mock${i}@example.invalid`,consent:true});
test('active producer is not labelled orphan; snapshot excludes later enqueues without blocking them',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-coordination-'));
 try{
  await withCommercialOperation(directory,async()=>{
   const tmp=path.join(directory,'.commercial-enqueue-active.tmp');await fs.writeFile(tmp,'synthetic');
   await assert.rejects(coordinateCommercialRecovery({directory,env,consumeSnapshot:()=>assert.fail('not permitted')}),{code:'EEXIST'});
   await fs.unlink(tmp);
  },{name:'.commercial-enqueue.lock'});
  await enqueueCommercialLead(lead(1),{env,directory});let release,entered;const ready=new Promise(r=>entered=r),pause=new Promise(r=>release=r);
  const recovering=coordinateCommercialRecovery({directory,env,consumeSnapshot:async files=>{assert(Object.isFrozen(files));assert.equal(files.length,1);entered();await pause;return files.length;}});
  await ready;assert.equal((await enqueueCommercialLead(lead(2),{env,directory})).status,202);release();assert.equal(await recovering,1);
  assert.equal(await coordinateCommercialRecovery({directory,env,consumeSnapshot:async files=>files.length}),2);
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
test('orphan after crash and excessive queue inventory stop before consumer',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-coordination-review-'));let calls=0;
 try{
  await fs.writeFile(path.join(directory,'.commercial-enqueue-crash.tmp'),'synthetic');
  await assert.rejects(coordinateCommercialRecovery({directory,env,consumeSnapshot:()=>calls++}),/reconciliation/);assert.equal(calls,0);
  await fs.unlink(path.join(directory,'.commercial-enqueue-crash.tmp')); // Synthetic fixture setup only.
  await enqueueCommercialLead(lead(1),{env,directory});await enqueueCommercialLead(lead(2),{env,directory});
  await assert.rejects(coordinateCommercialRecovery({directory,env,maxRecords:1,consumeSnapshot:()=>calls++}),/bound/);assert.equal(calls,0);
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});
