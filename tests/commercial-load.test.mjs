import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {createCommercialDelivery} from '../lib/commercial-delivery.mjs';
const env={COMMERCIAL_RETENTION_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid'};
test('20 distinct concurrent synthetic inquiries fail fast under held provider; next inquiry works after drain',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-load-'));let release,enteredResolve,events=0,mails=0;
 const entered=new Promise(r=>enteredResolve=r),pause=new Promise(r=>release=r);
 const adapter=createCommercialDelivery({fetcher:async(url,opts={})=>{
  if(url.includes('/people?'))return Response.json({people:[{id:11}]});
  if(url.includes('/tasks?'))return Response.json({tasks:[]});
  if(url.endsWith('/events')){events++;enteredResolve();await pause;return Response.json({id:11,assignedUserId:1},{status:201});}
  if(url.endsWith('/tasks'))return Response.json({id:12},{status:201});
  throw Error('unexpected');
 },sendMail:async()=>{mails++;return {accepted:['info@primebrokerage.ca']}}});
 const submit=i=>adapter.accept({name:'Synthetic '+i,email:`mock${i}@example.invalid`,consent:true},{env,directory});
 try{
  const first=submit(0);await entered;
  const others=await Promise.allSettled(Array.from({length:19},(_,i)=>submit(i+1)));
  assert(others.every(r=>r.status==='rejected' && r.reason.code==='EEXIST'));assert.equal(events,1);assert.equal(mails,0);
  await assert.rejects(adapter.recover({env,directory}),{code:'EEXIST'});
  release();assert.equal((await first).status,200);assert.equal((await submit(20)).status,200);assert.equal(events,2);assert.equal(mails,2);
  assert.equal((await fs.readdir(directory)).filter(f=>f.endsWith('.json')).length,2);
 }finally{release();await fs.rm(directory,{recursive:true,force:true});}
});
test('recovery holding queue prevents intake without creating an inquiry',async()=>{
 const {withCommercialOperation}=await import('../lib/commercial-operation-lock.mjs');
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-recovery-load-'));let calls=0;
 try{await withCommercialOperation(directory,async()=>{
  const a=createCommercialDelivery({fetcher:async()=>{calls++;},sendMail:async()=>{calls++;}});
  await assert.rejects(a.accept({name:'Mock Only',email:'mock@example.invalid',consent:true},{env,directory}),{code:'EEXIST'});assert.equal(calls,0);
 });assert.deepEqual(await fs.readdir(directory),[]);}finally{await fs.rm(directory,{recursive:true,force:true});}
});
