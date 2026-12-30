import test from 'node:test';
import assert from 'node:assert/strict';
import { mapSoldRecord, reportedDate } from '../lib/vow-data.mjs';
import { soldSearchFilters, soldFeedQuery, rowMatchesSoldFilters, createVowClient } from '../lib/vow-client.mjs';

const row = { ListOfficeName:'SYNTHETIC TEST BROKERAGE',ListingKey: 'SYNTHETIC-ONLY', MlsStatus: 'Sold', TransactionType:'For Sale', ClosePrice: 480000, ListPrice: 500000, CloseDate: '2026-10-01', DaysOnMarket: 0, InternetEntireListingDisplayYN:true, InternetAddressDisplayYN:true, ListingContractDate:'2026-09-01' };
const account = { accountId: 'test-only', verified: true, role: 'client', termsAcceptedAt: 1, expiresAt: 10000, permissions: ['vow:consumer:sold'] };
const env = { TREB_VOW_TOKEN: 'synthetic-not-a-credential' };

test('sold values retain unknowns and cannot substitute an asking price or invented ratio', () => {
  assert.equal(mapSoldRecord(row).soldToListPercent, 96);
  for (const value of [undefined, null, '', ' ', 0, -1, 'unknown', Infinity]) {
    const sold = mapSoldRecord({ ...row, ClosePrice: value });
    assert.equal(sold.soldPrice, null);
    assert.equal(sold.soldToListPercent, null);
    assert.equal(sold.listPrice, 500000);
  }
  assert.equal(mapSoldRecord(row).daysOnMarket, 0);
  assert.equal(mapSoldRecord(row).beds, null);
  assert.equal(mapSoldRecord({ ...row, MlsStatus: 'Sold Conditional' }), null);
  assert.equal(mapSoldRecord({ ...row, MlsStatus: 'Leased' }), null);
  assert.equal(reportedDate('2026-02-30'), null);
});
test('unapproved, unverified, expired, revoked and agent accounts make no upstream request', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; throw Error('must not fetch'); };
  const disabled = createVowClient({ resolveSession: async () => account, env, fetchImpl });
  await assert.rejects(disabled.searchSold({}, { city: 'Test City' }), { status: 503 });
  for (const session of [null, {...account, verified:false}, {...account, expiresAt:1}, {...account, revoked:true}, {...account, termsAcceptedAt:0}, {...account, termsAcceptedAt:999999}, {...account, role:'agent'}, {...account, permissions:[]}, {...account, permissions:'vow:consumer:sold'}]) {
    const client = createVowClient({ enabled:true, resolveSession:async () => session, now:() => 100, env, fetchImpl });
    await assert.rejects(client.searchSold({ verified:true }, { city:'Test City' }), error => [401,403].includes(error.status));
  }
  assert.equal(calls, 0);
});
test('verified consumer search is scoped, escaped, private and never follows provider links', async () => {
  let request;
  const client = createVowClient({ enabled:true, resolveSession:async () => account, now:() => 100, env,
    fetchImpl:async (url, options) => { request={url,options}; return {ok:true,json:async () => ({value:[{...row,City:"O'Brien"},{...row,City:"O'Brien",ListingKey:'OTHER',MlsStatus:'Active'}], '@odata.nextLink':'https://untrusted.invalid/'})}; } });
  const result = await client.searchSold({}, {city:"O'Brien",page:2,limit:2});
  assert.equal(result.listings.length, 1);
  assert(result.hasNext);
  assert(!request.url.includes('+'));
  assert.equal(new URL(request.url).searchParams.get('$skip'), '2');
  assert(new URL(request.url).searchParams.get('$filter').includes("City eq 'O''Brien'"));
  assert(new URL(request.url).searchParams.get('$filter').includes("startswith(City,'O''Brien ')"));
  assert(new URL(request.url).searchParams.get('$filter').includes('InternetEntireListingDisplayYN eq true'));
  assert.equal(request.options.cache, 'no-store');
  assert.equal(request.options.redirect, 'error');
  assert(!JSON.stringify(result).includes(env.TREB_VOW_TOKEN));
});
test('seller listing and address permissions fail closed and pre-2003 listings are excluded', () => {
  const synthetic={...row,UnparsedAddress:'SYNTHETIC WITHHELD ADDRESS',PostalCode:'SYNTHETIC',Latitude:1,Longitude:1};
  assert.equal(mapSoldRecord(synthetic).address,synthetic.UnparsedAddress);
  for(const permission of [false,null,undefined,'true','Y']) {
    assert.equal(mapSoldRecord({...synthetic,InternetEntireListingDisplayYN:permission}),null);
    const hidden=mapSoldRecord({...synthetic,InternetAddressDisplayYN:permission});
    assert.equal(hidden.address,null);
    assert(!JSON.stringify(hidden).includes('SYNTHETIC WITHHELD ADDRESS'));
    assert(!('PostalCode' in hidden));
    assert(!('Latitude' in hidden));
  }
  for(const date of ['2002-12-31',null,undefined,'invalid'])
    assert.equal(mapSoldRecord({...synthetic,ListingContractDate:date}),null);
  assert(mapSoldRecord({...synthetic,ListingContractDate:'2003-01-01'}));
});
test('invalid scope/configuration and malformed provider payloads never appear as empty results', async () => {
  const options = {enabled:true,resolveSession:async () => account,now:() => 100,env};
  for (const criteria of [{}, {city:'Test City',page:0}, {city:'Test City',limit:51}])
    await assert.rejects(createVowClient(options).searchSold({},criteria), {status:400});
  await assert.rejects(createVowClient({...options,env:{...env,TREB_VOW_BASE_URL:'https://other.invalid/odata'}}).searchSold({}, {city:'Test City'}), {status:503});
  for (const payload of [{}, {value:'invalid'}, {value:[null]}, {value:[{}]}, {value:Array(25).fill(row)}])
    await assert.rejects(createVowClient({...options,fetchImpl:async () => ({ok:true,json:async () => payload})}).searchSold({}, {city:'Test City'}), {status:502});
});
test('attribution is retained and a paginated inquiry cannot retrieve more than 100 listings', async () => {
  const attributed = mapSoldRecord({...row,ListOfficeName:' Synthetic Test Brokerage ',ListAgentFullName:'Synthetic Agent',PropertyType:'Residential'});
  assert.equal(attributed.listOfficeName,'Synthetic Test Brokerage');
  assert.equal(attributed.listAgentName,'Synthetic Agent');
  assert.equal(mapSoldRecord({...row,ListOfficeName:null}),null);
  let calls=0;
  const client=createVowClient({enabled:true,resolveSession:async()=>account,now:()=>100,env,fetchImpl:async url=>{
    calls++;
    const params=new URL(url).searchParams;
    assert.equal(params.get('$skip'),'96');
    assert.equal(params.get('$top'),'4');
    assert(params.get('$select').includes('ListOfficeName'));
    return {ok:true,json:async()=>({value:Array.from({length:4},(_,i)=>({...row,ListingKey:'SYNTHETIC-FINAL-'+i})),'@odata.nextLink':'synthetic-next'})};
  }});
  assert.equal((await client.searchSold({}, {city:'Synthetic City',page:5,limit:24})).hasNext,false);
  await assert.rejects(client.searchSold({}, {city:'Synthetic City',page:6,limit:24}),{status:400});
  assert.equal(calls,1);
});

test('both roles withhold rows outside the requested city when the provider ignores its market filter', async () => {
  const cities=['Synthetic City','Synthetic City North','Synthetic Cityville','Unrelated City',null,''];
  for(const mode of ['consumer','member']) {
    const session=mode==='consumer'?account:{...account,role:'agent',memberAcknowledgedAt:1,permissions:['vow:member:residential-service']};
    const client=createVowClient({enabled:true,resolveSession:async()=>session,now:()=>100,env,accessMode:mode,authorizeMemberContext:async()=>true,
      fetchImpl:async()=>Response.json({value:cities.map((City,i)=>({...row,ListingKey:'SYNTHETIC-'+i,City,PropertyType:'Residential Freehold',UnparsedAddress:i>1?'SYNTHETIC OUT-OF-SCOPE ADDRESS':'SYNTHETIC PERMITTED ADDRESS'}))})});
    const result=await client.searchSold({},{city:'Synthetic City'});
    assert.deepEqual(result.listings.map(item=>item.id),['SYNTHETIC-0','SYNTHETIC-1']);
    assert(!JSON.stringify(result).includes('SYNTHETIC OUT-OF-SCOPE ADDRESS'));
  }
});

test('Grand Bend uses an exact community within Lambton Shores and withholds other or missing regions for either role', async () => {
  for(const mode of ['consumer','member']) {
    let requestUrl;
    const session=mode==='consumer'?account:{...account,role:'agent',memberAcknowledgedAt:1,permissions:['vow:member:residential-service']};
    const scoped={...row,City:'Lambton Shores',CityRegion:'Grand Bend',PropertyType:'Residential Freehold'};
    const candidates=[scoped,{...scoped,ListingKey:'OTHER-REGION',CityRegion:'Synthetic Other Community'}, {...scoped,ListingKey:'MISSING-REGION',CityRegion:null},{...scoped,ListingKey:'PREFIX-REGION',CityRegion:'Grand Bend Extended'},{...scoped,ListingKey:'WRONG-CITY',City:'Unrelated City'}];
    const client=createVowClient({enabled:true,resolveSession:async()=>session,now:()=>100,env,accessMode:mode,authorizeMemberContext:async()=>true,
      fetchImpl:async url=>{requestUrl=url;return Response.json({value:candidates});}});
    const result=await client.searchSold({},{city:'Grand Bend'});
    assert.deepEqual(result.listings.map(item=>item.id),['SYNTHETIC-ONLY']);
    const query=new URL(requestUrl).searchParams;
    assert(query.get('$filter').includes("City eq 'Lambton Shores'"));
    assert(query.get('$filter').includes("and CityRegion eq 'Grand Bend'"));
    assert(query.get('$select').split(',').includes('CityRegion'));
    if(mode==='member')assert(query.get('$filter').includes("PropertyType eq 'Residential Freehold'"));
  }
});

test('Exeter uses exact South Huron community boundaries for consumer and Member sold search',async()=>{
 for(const mode of ['consumer','member']){
  let requestUrl;
  const session=mode==='consumer'?account:{...account,role:'agent',memberAcknowledgedAt:1,permissions:['vow:member:residential-service']};
  const scoped={...row,City:'South Huron',CityRegion:'Exeter',PropertyType:'Residential Freehold'};
  const candidates=[scoped,{...scoped,ListingKey:'OTHER',CityRegion:'Synthetic Other Community'},{...scoped,ListingKey:'MISSING',CityRegion:null},{...scoped,ListingKey:'LOOKALIKE',CityRegion:'Exeter Extended'},{...scoped,ListingKey:'WRONG-CITY',City:'Unrelated City'}];
  const client=createVowClient({enabled:true,resolveSession:async()=>session,now:()=>100,env,accessMode:mode,authorizeMemberContext:async()=>true,fetchImpl:async url=>{requestUrl=url;return Response.json({value:candidates});}});
  const result=await client.searchSold({},{city:'Exeter'});assert.deepEqual(result.listings.map(item=>item.id),['SYNTHETIC-ONLY']);
  const query=new URL(requestUrl).searchParams;assert(query.get('$filter').includes("City eq 'South Huron'"));assert(query.get('$filter').includes("and CityRegion eq 'Exeter'"));assert(query.get('$select').split(',').includes('CityRegion'));
 }
});

test('sold date/category narrowing is inclusive and rechecked for both roles when provider ignores filters',async()=>{
 for(const mode of ['consumer','member']){
  let requestUrl;const session=mode==='consumer'?account:{...account,role:'agent',memberAcknowledgedAt:1,permissions:['vow:member:residential-service']};
  const base={...row,City:'Synthetic City',PropertyType:'Residential Freehold'};
  const rows=[{...base,ListingKey:'FIRST',CloseDate:'2026-09-01'},{...base,ListingKey:'LAST',CloseDate:'2026-10-01'},{...base,ListingKey:'BEFORE',CloseDate:'2026-08-31'},{...base,ListingKey:'AFTER',CloseDate:'2026-10-02'},{...base,ListingKey:'MISSING',CloseDate:null},{...base,ListingKey:'TYPE',PropertyType:'Residential Condo & Other'}];
  const client=createVowClient({enabled:true,resolveSession:async()=>session,now:()=>100,env,accessMode:mode,authorizeMemberContext:async()=>true,fetchImpl:async url=>{requestUrl=url;return Response.json({value:rows});}});
  const result=await client.searchSold({},{city:'Synthetic City',soldFrom:'2026-09-01',soldTo:'2026-10-01',propertyType:'Residential Freehold'});
  assert.deepEqual(result.listings.map(x=>x.id),['FIRST','LAST']);const filter=new URL(requestUrl).searchParams.get('$filter');assert(filter.includes('CloseDate ge 2026-09-01'));assert(filter.includes('CloseDate le 2026-10-01'));assert(filter.includes("PropertyType eq 'Residential Freehold'"));
 }
});
test('invalid, inverted or injected sold filters fail before any provider request',async()=>{
 let calls=0;const client=createVowClient({enabled:true,resolveSession:async()=>account,now:()=>100,env,fetchImpl:async()=>{calls++;return Response.json({value:[]});}});
 for(const filters of [{soldFrom:'2026-02-30'},{soldFrom:'2002-01-01'},{soldTo:'2026-01-01T00:00:00Z'},{soldFrom:'2026-10-01',soldTo:'2026-09-01'},{propertyType:"Residential' or true"},{soldFrom:123}])await assert.rejects(client.searchSold({},{city:'Synthetic City',...filters}),{status:400});
 assert.equal(calls,0);
});

test('same-date sold results retain a stable page boundary for either role',async()=>{
 for(const mode of ['consumer','member']){
  let calls=0;
  const session=mode==='consumer'?account:{...account,role:'agent',memberAcknowledgedAt:1,permissions:['vow:member:residential-service']};
  const rows=Array.from({length:6},(_,i)=>({...row,ListingKey:'SYNTHETIC-TIE-'+i,City:'Synthetic City',PropertyType:'Residential Freehold'}));
  const client=createVowClient({enabled:true,resolveSession:async()=>session,now:()=>100,env,accessMode:mode,authorizeMemberContext:async()=>true,
   fetchImpl:async url=>{
    const params=new URL(url).searchParams,offset=Number(params.get('$skip')),size=Number(params.get('$top'));
    // Equal sale dates have no promised relative order unless a unique key is
    // requested. Model a provider choosing a different allowed tie order on
    // each inquiry; no real source data or connection is used.
    const stable=params.get('$orderby')==='CloseDate desc,ListingKey asc';
    const shift=stable?0:calls++%rows.length;
    const ordered=[...rows.slice(shift),...rows.slice(0,shift)];
    return Response.json({value:ordered.slice(offset,offset+size),...(offset+size<rows.length?{'@odata.nextLink':'synthetic-next'}:{})});
   }});
  const ids=[];
  for(let page=1;page<=3;page++)ids.push(...(await client.searchSold({},{city:'Synthetic City',page,limit:2})).listings.map(x=>x.id));
  assert.deepEqual(ids,rows.map(x=>x.ListingKey));
 }
});

test('sold searches withhold lease and unknown transaction types even if the provider ignores its filter',async()=>{
 for(const mode of ['consumer','member']){
  const session=mode==='consumer'?account:{...account,role:'agent',memberAcknowledgedAt:1,permissions:['vow:member:residential-service']};
  const base={...row,City:'Synthetic City',PropertyType:'Residential Freehold',TransactionType:'For Sale'};
  let selected;
  const rows=[base,...['For Lease','For Sale or Lease',null,undefined].map((TransactionType,i)=>({...base,ListingKey:'SYNTHETIC-WITHHOLD-'+i,TransactionType}))];
  const client=createVowClient({enabled:true,resolveSession:async()=>session,now:()=>100,env,accessMode:mode,authorizeMemberContext:async()=>true,fetchImpl:async url=>{selected=new URL(url).searchParams.get('$select');return Response.json({value:rows});}});
  const result=await client.searchSold({},{city:'Synthetic City'});
  assert.deepEqual(result.listings.map(x=>x.id),['SYNTHETIC-ONLY']);
  assert(selected.split(',').includes('TransactionType'));
 }
});

// Entirely synthetic malformed values; no provider records.
test('sold prices reject non-decimal numeric text rather than inventing a price', () => {
  for (const value of ['0x10','0b101','0o17','Infinity','480000 dollars']) {
    const mapped = mapSoldRecord({...row, ClosePrice:value});
    assert.equal(mapped.soldPrice,null);
    assert.equal(mapped.soldToListPercent,null);
  }
  for (const value of ['480000',' 480000.00 ','4.8e5'])
    assert.equal(mapSoldRecord({...row,ClosePrice:value}).soldPrice,480000);
});


test('both roles complete bounded short pages without following continuation links or skipping withheld rows', async () => {
  for (const accessMode of ['consumer','member']) {
    const session = accessMode === 'consumer' ? account : {...account,role:'agent',memberAcknowledgedAt:1,permissions:['vow:member:residential-service']};
    const rows=Array.from({length:28},(_,i)=>({...row,ListingKey:'SYNTHETIC-'+i,City:'Synthetic City',PropertyType:'Residential Freehold',InternetEntireListingDisplayYN:i!==2}));
    const calls=[];
    const client=createVowClient({enabled:true,resolveSession:async()=>session,now:()=>100,env,accessMode,authorizeMemberContext:async()=>true,
      fetchImpl:async(url,options)=>{
        const u=new URL(url),skip=Number(u.searchParams.get('$skip')),top=Number(u.searchParams.get('$top'));
        calls.push({u,options,skip,top});
        const value=rows.slice(skip,skip+Math.min(10,top));
        return Response.json({value,...(skip+value.length<rows.length?{'@odata.nextLink':'https://untrusted.invalid/never-follow'}:{})});
      }});
    const result=await client.searchSold({},{city:'Synthetic City',soldFrom:'2026-01-01'});
    assert.deepEqual(calls.map(c=>[c.skip,c.top]),[[0,24],[10,14],[20,4]]);
    assert.equal(result.listings.length,23);assert.equal(result.hasNext,true);
    assert.deepEqual(result.listings.map(r=>r.id),rows.slice(0,24).filter(r=>r.InternetEntireListingDisplayYN).map(r=>r.ListingKey));
    assert.equal(new Set(calls.map(c=>c.options.signal)).size,1,'One shared request deadline');
    for(const c of calls){
      assert.equal(c.u.origin,'https://query.ampre.ca');assert.equal(c.u.pathname,'/odata/Property');
      assert.equal(c.u.searchParams.get('$filter'),calls[0].u.searchParams.get('$filter'));
      assert.equal(c.u.searchParams.get('$orderby'),'CloseDate desc,ListingKey asc');
      assert.equal(c.options.redirect,'error');
    }
  }
});

test('short-page completion fails safely on empty continuation, repeated rows, failures and exhausted request budget', async () => {
  for(const scenario of ['empty','duplicate','failure','budget']){
    let calls=0;
    const client=createVowClient({enabled:true,resolveSession:async()=>account,now:()=>100,env,fetchImpl:async()=>{
      calls++;
      if(scenario==='failure' && calls===2)throw Error('synthetic provider failure');
      const value=scenario==='empty'?[]:[{...row,City:'Synthetic City',ListingKey:scenario==='duplicate'?'SYNTHETIC-SAME':'SYNTHETIC-'+calls}];
      return Response.json({value,'@odata.nextLink':'synthetic-next'});
    }});
    await assert.rejects(()=>client.searchSold({},{city:'Synthetic City'}),{status:502});
    assert.equal(calls,scenario==='empty'?1:scenario==='budget'?5:2);
  }
});

test('short-page completion respects the final inquiry capacity and genuine terminal pages',async()=>{
  for(const continuation of [true,false]){
    const requests=[];
    const client=createVowClient({enabled:true,resolveSession:async()=>account,now:()=>100,env,fetchImpl:async(url)=>{
      const params=new URL(url).searchParams;requests.push([Number(params.get('$skip')),Number(params.get('$top'))]);
      return Response.json({value:[{...row,City:'Synthetic City',ListingKey:'SYNTHETIC-'+requests.length}],...(continuation?{'@odata.nextLink':'synthetic-next'}:{})});
    }});
    const result=await client.searchSold({},{city:'Synthetic City',page:5,limit:24});
    assert.deepEqual(requests,continuation?[[96,4],[97,3],[98,2],[99,1]]:[[96,4]]);
    assert.equal(result.listings.length,continuation?4:1);assert.equal(result.hasNext,false);
  }
});

 test('missing or malformed listing-brokerage attribution withholds the sold record',()=>{
 for(const ListOfficeName of [undefined,null,'','   ',42,{},[]])
  assert.equal(mapSoldRecord({...row,ListOfficeName}),null);
 assert.equal(mapSoldRecord({...row,ListOfficeName:' Synthetic Brokerage '}).listOfficeName,'Synthetic Brokerage');
 });
test('both sold adapters withhold unattributed rows without leaking their identifiers',async()=>{
 for(const accessMode of ['consumer','member']){
  const session=accessMode==='consumer'?account:{...account,role:'agent',memberAcknowledgedAt:1,permissions:['vow:member:residential-service']};
  const base={...row,City:'Synthetic City',PropertyType:'Residential Freehold'};
  const client=createVowClient({enabled:true,accessMode,resolveSession:async()=>session,authorizeMemberContext:async()=>true,now:()=>100,env,
   fetchImpl:async()=>Response.json({value:[{...base,ListingKey:'ATTRIBUTED'},{...base,ListingKey:'WITHHELD-MISSING-BROKERAGE',ListOfficeName:null}]})});
  const result=await client.searchSold({},{city:'Synthetic City'});
  assert.deepEqual(result.listings.map(x=>x.id),['ATTRIBUTED']);
  assert(!JSON.stringify(result).includes('WITHHELD-MISSING-BROKERAGE'));
 }
});


test('provider matching totals stay separate from displayed rows and never expand the inquiry', async () => {
  for(const count of [1108,undefined,null,'1108',-1,1.5,Number.MAX_SAFE_INTEGER+1,0]){
    const requests=[];
    const client=createVowClient({enabled:true,resolveSession:async()=>account,now:()=>100,env,
      fetchImpl:async url=>{requests.push(new URL(url));return {ok:true,json:async()=>({value:[{...row,City:'Synthetic City'}],'@odata.count':count})};}});
    const result=await client.searchSold({}, {city:'Synthetic City',page:5,limit:24});
    assert.equal(result.matchingCount,count===1108?1108:null);
    assert.equal(result.listings.length,1);assert.equal(result.hasNext,false);
    assert.equal(requests.length,1);assert.equal(requests[0].searchParams.get('$top'),'4');
    assert.equal(requests[0].searchParams.get('$skip'),'96');assert.equal(requests[0].searchParams.get('$count'),'true');
  }
});


test('comparable bounds reject invalid inputs and enforce ClosePrice and bedroom values', () => {
 const filters=soldSearchFilters({minSoldPrice:'400000',maxSoldPrice:'600000',minBeds:'0',maxBeds:'3'});
 const query=new URLSearchParams(soldFeedQuery('London',24,0,true,filters)).get('$filter');
 for(const expected of ['ClosePrice ge 400000','ClosePrice le 600000','BedroomsTotal ge 0','BedroomsTotal le 3'])assert(query.includes(expected));
 assert(rowMatchesSoldFilters({...row,BedroomsTotal:0},filters));
 assert(rowMatchesSoldFilters({...row,ClosePrice:'600000',BedroomsTotal:'3'},filters));
 for(const changes of [{ClosePrice:null},{ClosePrice:0},{ClosePrice:399999},{ClosePrice:600001},{BedroomsTotal:null},{BedroomsTotal:4}])
   assert.equal(rowMatchesSoldFilters({...row,BedroomsTotal:2,...changes},filters),false);
 for(const bad of [{minSoldPrice:'1 or 1 eq 1'},{minSoldPrice:'-1'},{maxSoldPrice:'0'},{minBeds:'2.5'},{maxBeds:'21'},{minBeds:true},{minSoldPrice:'900000',maxSoldPrice:'500000'},{minBeds:'4',maxBeds:'2'}])
   assert.throws(()=>soldSearchFilters(bad),{status:400});
 assert(rowMatchesSoldFilters({...row,ClosePrice:null,BedroomsTotal:null},{}));
});
