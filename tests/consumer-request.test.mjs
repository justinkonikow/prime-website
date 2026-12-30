import test from 'node:test';
import assert from 'node:assert/strict';
import {requestConsumer} from '../src/consumer-request.mjs';
const stall=signal=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}));
test('client status timeout gives a recoverable connection error',async()=>{
 await assert.rejects(requestConsumer('status',undefined,{timeoutMs:10,fetchImpl:async(url,o)=>{
 assert.equal(url,'/api/portal/status');assert.equal(o.cache,'no-store');return stall(o.signal);
 }}),/Check your connection and retry/);
});
test('interrupted registration and verification never replay or claim failure to save',async()=>{
 for(const route of ['register','verify']){
 let calls=0;
 await assert.rejects(requestConsumer(route,{synthetic:true},{timeoutMs:10,fetchImpl:async(url,o)=>{
 calls++;assert.equal(o.credentials,'same-origin');assert.equal(o.method,'POST');return {ok:true,json:()=>stall(o.signal)};
 }}),/request may have completed/);
 assert.equal(calls,1);
 }
});
test('normal and denied client responses keep existing acceptance semantics',async()=>{
 assert.deepEqual(await requestConsumer('register',{}, {fetchImpl:async()=>({ok:true,json:async()=>({accepted:true})})}),{accepted:true});
 await assert.rejects(requestConsumer('verify',{}, {fetchImpl:async()=>({ok:false,status:403,json:async()=>({error:'Expired link'})})}),{message:'Expired link',status:403});
});
