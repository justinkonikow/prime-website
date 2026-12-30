import test from 'node:test';
import assert from 'node:assert/strict';
import {confirmPortalSignOut} from '../src/portal-signout.mjs';

test('protected UI is hidden before a pending logout and stays hidden on network failure',async()=>{
  const events=[];let reject;
  const pending=confirmPortalSignOut(()=>{events.push('request');return new Promise((_,r)=>reject=r);},()=>events.push('hidden'),()=>events.push('confirmed'));
  assert.deepEqual(events,['hidden','request']);
  reject(Error('Synthetic network interruption'));
  await assert.rejects(pending);assert.deepEqual(events,['hidden','request']);
  await confirmPortalSignOut(async()=>({signedOut:true}),()=>events.push('hidden'),()=>events.push('confirmed'));
  assert.deepEqual(events,['hidden','request','hidden','confirmed']);
});
test('successful HTTP without exact server confirmation never reports signed out',async()=>{
  for(const result of [undefined,null,{}, {signedOut:false},{signedOut:'true'}]){
    let hidden=false,confirmed=false;
    await assert.rejects(confirmPortalSignOut(async()=>result,()=>hidden=true,()=>confirmed=true),/could not be confirmed/);
    assert.equal(hidden,true);assert.equal(confirmed,false);
  }
});
