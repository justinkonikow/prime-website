// Composition proof with fake transports. Not a production entry point.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {startCommercialRuntime} from '../lib/commercial-inquiry-runtime.mjs';
import {enqueueCommercialLead} from '../lib/commercial-enqueue.mjs';
import {coordinateCommercialRecovery} from '../lib/commercial-recovery-coordinator.mjs';
import {consumeCommercialSnapshot} from '../lib/commercial-snapshot-consumer.mjs';
const envBase={COMMERCIAL_RUNTIME_APPROVED:'1',COMMERCIAL_INTAKE_ENABLED:'1',COMMERCIAL_ROUTING_APPROVED:'1',COMMERCIAL_RECOVERY_APPROVED:'1',COMMERCIAL_SNAPSHOT_REVIEWED:'1',COMMERCIAL_ENQUEUE_EXCLUSIVE_APPROVED:'1',COMMERCIAL_RETENTION_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid'};
test('actual HTTP queued receipt, stalled worker, concurrent durable admission and next-snapshot completion',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-composition-'));const env={...envBase,LEAD_DIRECTORY:directory};let runtime,release,enteredResolve,events=0,mails=0;const taskNames=new Map();
 const entered=new Promise(r=>enteredResolve=r),pause=new Promise(r=>release=r);
 const fetcher=async(url,o={})=>{
  if(url.includes('/people?'))return Response.json({people:[{id:11}]});
  if(url.includes('/tasks?'))return Response.json({tasks:[]});
  if(url.endsWith('/events')){events++;if(events===1){enteredResolve();await pause;}return Response.json({id:11,assignedUserId:1},{status:201});}
  if(url.endsWith('/tasks')){const id=12+taskNames.size;taskNames.set(id,JSON.parse(o.body).name);return Response.json({id},{status:201});}
  const id=Number(url.split('/').at(-1));if(taskNames.has(id))return Response.json({id,personId:11,assignedUserId:1,name:taskNames.get(id)});throw Error('unexpected mock');
 };
 const recover=()=>coordinateCommercialRecovery({directory,env,consumeSnapshot:files=>consumeCommercialSnapshot(files,{directory,env,fetcher,sendMail:async()=>{mails++;return {accepted:['info@primebrokerage.ca']}}})});
 try{
  runtime=await startCommercialRuntime({env,accept:enqueueCommercialLead,recover});
  const base=`http://127.0.0.1:${runtime.address().port}/api/commercial-inquiries`;
  const post=i=>fetch(base,{method:'POST',headers:{origin:'https://commercial.primebrokerage.ca','content-type':'application/json'},body:JSON.stringify({name:'Synthetic '+i,email:`mock${i}@example.invalid`,consent:true,sourcePage:'https://commercial.primebrokerage.ca/'})});
  const first=await post(1);assert.equal(first.status,202);assert.equal((await first.json()).queued,true);assert.equal(events,0);
  const work=recover();await entered;const next=await post(2);assert.equal(next.status,202);assert.equal(events,1);
  const duplicate=await post(2);assert.equal(duplicate.status,202);assert.equal((await runtime.inspect()).pending,2);
  release();await work;assert.equal(events,1);await recover();assert.equal(events,2);assert.equal(mails,2);assert.equal((await runtime.inspect()).pending,0);
 }finally{release();if(runtime)await runtime.stop();await fs.rm(directory,{recursive:true,force:true});}
});
