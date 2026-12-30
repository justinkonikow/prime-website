import test from 'node:test';
import assert from 'node:assert/strict';
import {createVowClient} from '../lib/vow-client.mjs';

// Synthetic transitions only: never edit or retain real provider listings.
for (const accessMode of ['consumer','member']) {
  test(`${accessMode}: each new search reflects corrections, display withdrawal, removal and upstream failure`, async () => {
    const row = {ListOfficeName:'SYNTHETIC TEST BROKERAGE',ListingKey:'SYNTHETIC-REMOVAL',City:'Synthetic City',MlsStatus:'Sold',TransactionType:'For Sale',PropertyType:'Residential Freehold',ClosePrice:480000,CloseDate:'2026-10-01',ListingContractDate:'2026-09-01',InternetEntireListingDisplayYN:true,InternetAddressDisplayYN:true,UnparsedAddress:'SYNTHETIC ADDRESS'};
    const session = {accountId:'synthetic',verified:true,expiresAt:10000,termsAcceptedAt:1,memberAcknowledgedAt:1,role:accessMode==='member'?'agent':'client',permissions:[accessMode==='member'?'vow:member:residential-service':'vow:consumer:sold']};
    let current = [row], ok = true, calls = 0;
    const client = createVowClient({enabled:true,accessMode,resolveSession:async()=>session,authorizeMemberContext:async()=>true,now:()=>100,env:{TREB_VOW_TOKEN:'synthetic-only'},fetchImpl:async (_url,options)=>{
      calls++;assert.equal(options.cache,'no-store');
      return {ok,json:async()=>({value:current})};
    }});
    const search = () => client.searchSold({}, {city:'Synthetic City'});
    assert.equal((await search()).listings[0].soldPrice,480000);
    current=[{...row,ClosePrice:475000}];
    assert.equal((await search()).listings[0].soldPrice,475000);
    current=[{...row,InternetAddressDisplayYN:false}];
    const hidden=await search();assert.equal(hidden.listings[0].address,null);
    assert(!JSON.stringify(hidden).includes('SYNTHETIC ADDRESS'));
    current=[{...row,InternetEntireListingDisplayYN:false}];
    assert.deepEqual((await search()).listings,[]);
    current=[{...row,MlsStatus:'Active'}];
    assert.deepEqual((await search()).listings,[]);
    current=[];assert.deepEqual((await search()).listings,[]);
    ok=false;await assert.rejects(search(),{status:502});
    assert.equal(calls,7);
  });
}
