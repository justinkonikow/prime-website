import test from 'node:test';
import assert from 'node:assert/strict';
import {requestMember} from '../src/member-request.mjs';
const stalled = signal => new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}));
test('stalled case loading releases with a retry error',async()=>{
 await assert.rejects(requestMember('cases',undefined,{timeoutMs:10,fetchImpl:async(url,o)=>stalled(o.signal)}),/Check your connection and retry/);
});
test('setup response-body timeout reports uncertainty and never resubmits',async()=>{
 let calls=0;
 await assert.rejects(requestMember('redeem',{password:'synthetic-only'},{timeoutMs:10,fetchImpl:async(url,o)=>{
  calls++;assert.equal(o.method,'POST');assert.equal(o.cache,'no-store');assert.equal(o.credentials,'same-origin');
  return {ok:true,json:()=>stalled(o.signal)};
 }}),/setup may have completed/);
 assert.equal(calls,1);
});
test('expired invitation retains HTTP status for existing recovery screen',async()=>{
 await assert.rejects(requestMember('redeem',{}, {fetchImpl:async()=>({ok:false,status:403,json:async()=>({error:'Expired'})})}),{message:'Expired',status:403});
});
test('successful account response clears its timer',async()=>{
 let signal;const result=await requestMember('status',undefined,{timeoutMs:10,fetchImpl:async(url,o)=>{signal=o.signal;return {ok:true,json:async()=>({signedIn:false})};}});
 assert.deepEqual(result,{signedIn:false});await new Promise(r=>setTimeout(r,20));assert.equal(signal.aborted,false);
});
