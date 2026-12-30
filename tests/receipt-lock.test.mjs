import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fork} from 'node:child_process';
import {withReceiptLock} from '../lib/receipt-lock.mjs';
import {retryPending} from '../lib/leads.mjs';

async function temporary(fn) {
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-receipt-lock-'));
  try{return await fn(directory);}finally{await fs.rm(directory,{recursive:true,force:true});}
}
async function workers(directory,choices) {
  const children=[],ready=[],results=[],exits=[];
  try {
    for(const checked of choices) {
      const child=fork(new URL('./fixtures/receipt-worker.mjs',import.meta.url),[],{
        env:{PRIME_RECEIPT_TEST_DIRECTORY:directory,PRIME_RECEIPT_TEST_CHECKED:checked?'1':'0'},silent:true,
      });children.push(child);
      ready.push(new Promise((resolve,reject)=>{
        child.on('message',m=>{if(m==='ready')resolve();});child.once('error',reject);child.once('exit',c=>{if(c)reject(Error('Worker failed before ready'));});
      }));
      results.push(new Promise((resolve,reject)=>{
        child.on('message',m=>{if(m?.result)resolve(m.result);else if(m?.error)reject(Error(m.error));});child.once('error',reject);child.once('exit',c=>{if(c)reject(Error('Worker failed'));});
      }));
      exits.push(new Promise((resolve,reject)=>child.once('exit',c=>c===0?resolve():reject(Error('Worker exit '+c)))));
    }
    await Promise.all(ready);children.forEach(c=>c.send('go'));
    const output=await Promise.all(results);await Promise.all(exits);return output;
  } finally {for(const c of children)if(c.exitCode===null)c.kill();}
}
async function assertOneDelivery(directory,results) {
  assert.equal(new Set(results.map(r=>r.body.reference)).size,1);
  assert.equal(results.filter(r=>!r.body.duplicate).length,1);
  const files=await fs.readdir(directory);assert.equal(files.filter(n=>n.endsWith('.lock')).length,0);
  assert.equal(files.filter(n=>n.endsWith('.json')).length,1);
  const calls=(await fs.readFile(path.join(directory,'provider-calls.ndjson'),'utf8')).trim().split('\n').map(JSON.parse);
  for(const channel of ['crm','email','task'])assert.equal(calls.filter(c=>c.channel===channel).length,1);
  const entry=JSON.parse(await fs.readFile(path.join(directory,files.find(n=>n.endsWith('.json'))),'utf8'));
  assert.equal(entry.newsletterRequest.state,'requested_not_confirmed');assert.equal(entry.newsletterRequest.deliveryHeld,true);
  return entry;
}

test('six simultaneous separate processes deliver one enquiry and retain one Deals request',{timeout:15000},()=>temporary(async directory=>{
  const results=await workers(directory,[true,true,true,true,true,true]);
  const entry=await assertOneDelivery(directory,results);
  assert.equal(new Set(results.map(r=>r.body.newsletter.requestId)).size,1);
  assert.equal(entry.channels.crm.personId,49429);
}));

test('concurrent checked and unchecked processes preserve affirmative request without replay',{timeout:15000},()=>temporary(async directory=>{
  await assertOneDelivery(directory,await workers(directory,[false,true,false,true]));
}));

test('existing lock is never aged out or removed and task is never called',()=>temporary(async directory=>{
  const file=path.join(directory,'receipt.json'),lock=file+'.lock';await fs.writeFile(lock,'existing-owner');
  await fs.utimes(lock,new Date(0),new Date(0));let calls=0;
  await assert.rejects(withReceiptLock(file,async()=>calls++,{waitMs:30,pollMs:5}),{code:'ERECEIPTBUSY'});
  assert.equal(calls,0);assert.equal(await fs.readFile(lock,'utf8'),'existing-owner');
}));

test('retry reports a busy receipt separately and leaves it untouched',()=>temporary(async directory=>{
  const file=path.join(directory,'receipt.json');await fs.writeFile(file,'unchanged');await fs.writeFile(file+'.lock','existing-owner');
  assert.deepEqual(await retryPending({directory,env:{}}),{processed:0,corrupt:0,busy:1,manual:1});
  assert.equal(await fs.readFile(file,'utf8'),'unchanged');assert.equal(await fs.readFile(file+'.lock','utf8'),'existing-owner');
}));

test('throwing task releases only its own lock and later work can proceed',()=>temporary(async directory=>{
  const file=path.join(directory,'receipt.json');
  await assert.rejects(withReceiptLock(file,async()=>{throw Error('controlled failure');}),/controlled failure/);
  assert.equal(await withReceiptLock(file,async()=>42),42);
  assert.equal((await fs.readdir(directory)).length,0);
}));

test('finishing an operation cannot remove a replacement lock',()=>temporary(async directory=>{
  const file=path.join(directory,'receipt.json'),lock=file+'.lock';
  await assert.rejects(withReceiptLock(file,async()=>{await fs.unlink(lock);await fs.writeFile(lock,'replacement-owner');}),{code:'ERECEIPTLOCKCHANGED'});
  assert.equal(await fs.readFile(lock,'utf8'),'replacement-owner');
  await assert.rejects(withReceiptLock(file,async()=>assert.fail('must remain blocked'),{waitMs:20,pollMs:5}),{code:'ERECEIPTBUSY'});
}));
