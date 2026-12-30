import test from 'node:test';
import assert from 'node:assert/strict';
import {searchQuery,getListings} from '../lib/listings.mjs';
const row=(id,price)=>({ListingKey:id,ListPrice:price,StandardStatus:'Active',InternetEntireListingDisplayYN:true,InternetAddressDisplayYN:true,City:'London'});
test('price ordering is server-side, stable, allowlisted and preserves search cap',()=>{
 for(const [sort,order] of [['price-asc','ListPrice asc,ListingKey asc'],['price-desc','ListPrice desc,ListingKey asc']]){
  const q=searchQuery({city:'London',sort,page:5,minPrice:300000});
  assert.equal(q.get('$orderby'),order);assert.equal(q.get('$skip'),'96');assert.equal(q.get('$top'),'4');assert.match(q.get('$filter'),/ListPrice ge 300000/);
 }
 for(const sort of ['bad','constructor','ListPrice asc&$top=10000'])assert.equal(searchQuery({sort}).get('$orderby'),'ModificationTimestamp desc,ListingKey asc');
});
test('region-wide price order merges all region results before slicing, preserving null prices',async()=>{
 for(const sort of ['price-asc','price-desc']){
  let calls=0;
  const result=await getListings({sort},async url=>{
   assert.equal(new URL(url).searchParams.get('$orderby'),sort==='price-asc'?'ListPrice asc,ListingKey asc':'ListPrice desc,ListingKey asc');
   const n=calls++;return Response.json({value:[row(`SYNTHETIC-${n}-A`,500000+n),row(`SYNTHETIC-${n}-B`,100000+n),row(`SYNTHETIC-${n}-C`,null)],'@odata.count':3});
  });
  assert(calls>1);assert.equal(result.value.length,calls*3);
  const prices=result.value.map(x=>x.ListPrice==null?-Infinity:x.ListPrice);
  for(let i=1;i<prices.length;i++)assert(sort==='price-asc'?prices[i]>=prices[i-1]:prices[i]<=prices[i-1]);
  assert(result.value.some(x=>x.ListPrice===null));
 }
});
