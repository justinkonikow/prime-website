import test from 'node:test';
import assert from 'node:assert/strict';
import {getListings, searchQuery} from '../lib/listings.mjs';
const row = i => ({ListingKey:`SYNTHETIC-${i}`, ListingId:`MLS-${i}`, StandardStatus:'Active', InternetEntireListingDisplayYN:true, InternetAddressDisplayYN:true});
test('short provider continuation cannot masquerade as complete search results', async () => {
  for (const page of [1,2,3]) {
    await assert.rejects(getListings({page}, async () => Response.json({value:Array.from({length:12},(_,i)=>row(i)), '@odata.count':300, '@odata.nextLink':'https://untrusted.invalid/next'})), /incomplete page/);
  }
});
test('short provider page without continuation also fails when count proves omission', async () => {
  await assert.rejects(getListings({city:'London'},async()=>Response.json({value:[row(1)],'@odata.count':25})), /incomplete page/);
});
test('legitimate final short page and genuinely empty search remain usable', async () => {
  const final=await getListings({city:'London',page:2},async()=>Response.json({value:[row(25)],'@odata.count':25}));
  assert.equal(final.value.length,1);
  const empty=await getListings({city:'London'},async()=>Response.json({value:[],'@odata.count':0}));
  assert.equal(empty.count,0);
});
test('fragmented provider pages fill requested window through trusted offsets only', async () => {
  const calls=[];
  const result=await getListings({city:'London',page:2},async value=>{
    const u=new URL(value);calls.push(u);assert.equal(u.origin,'https://prime-trreb-proxy.dark-tree-a5b4.workers.dev');
    assert.equal(u.searchParams.get('$orderby'),'ModificationTimestamp desc,ListingKey asc');
    const skip=Number(u.searchParams.get('$skip')),take=Math.min(7,Number(u.searchParams.get('$top')));
    return Response.json({value:Array.from({length:take},(_,i)=>row(skip+i)),'@odata.count':200,'@odata.nextLink':'https://untrusted.invalid/never-follow'});
  });
  assert.equal(result.value.length,24);assert.deepEqual(calls.map(u=>Number(u.searchParams.get('$skip'))),[24,31,38,45]);
  assert.equal(result.value[0].ListingKey,'SYNTHETIC-24');assert.equal(result.value.at(-1).ListingKey,'SYNTHETIC-47');
});
test('continuation remains within last display window and fails on moving counts or exhausted retry budget', async()=>{
  const calls=[];const last=await getListings({city:'London',page:5},async value=>{const u=new URL(value),skip=Number(u.searchParams.get('$skip')),take=Math.min(2,Number(u.searchParams.get('$top')));calls.push([skip,take]);return Response.json({value:Array.from({length:take},(_,i)=>row(skip+i)),'@odata.count':200});});
  assert.equal(last.value.length,4);assert.deepEqual(calls,[[96,2],[98,2]]);
  let moving=0;await assert.rejects(getListings({city:'London'},async()=>Response.json({value:[row(moving)],'@odata.count':100+moving++})),/incomplete page/);
  let tries=0;await assert.rejects(getListings({city:'London'},async()=>Response.json({value:[row(tries++)],'@odata.count':100})),/incomplete page/);assert.equal(tries,8);
});
test('broad fragmented windows merge stable keys and keep each scope bounded',async()=>{
  const offsets=[];await getListings({page:2},async value=>{const u=new URL(value),skip=Number(u.searchParams.get('$skip')),take=Math.min(12,Number(u.searchParams.get('$top')));offsets.push(skip);return Response.json({value:Array.from({length:take},(_,i)=>({...row(skip+i),ModificationTimestamp:'2026-11-27T00:00:00Z'})),'@odata.count':100});});
  assert.equal(offsets.length,12);assert(offsets.every(n=>[0,12,24,36].includes(n)));
});
