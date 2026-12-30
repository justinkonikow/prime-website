import test from 'node:test';
import assert from 'node:assert/strict';
import {createVowClient} from '../lib/vow-client.mjs';
// Fictional feed only; hold its response while server authority changes.
for (const role of ['consumer','member']) {
 for (const change of ['logout','expired','revoked','permission','identity',...(role==='member'?['case']:[]),'unchanged']) {
  test(`${role}: ${change} during a pending search`, async () => {
   let time=100, allowed=true, release, started;
   const ready=new Promise(resolve=>started=resolve);
   const body=new Promise(resolve=>release=resolve);
   let session={accountId:'synthetic-account',verified:true,expiresAt:1000,
    role:role==='member'?'agent':'client',termsAcceptedAt:1,memberAcknowledgedAt:1,
    permissions:[role==='member'?'vow:member:residential-service':'vow:consumer:sold']};
   const client=createVowClient({enabled:true,accessMode:role,now:()=>time,
    env:{TREB_VOW_TOKEN:'synthetic-only'},resolveSession:async()=>session,
    authorizeMemberContext:async()=>allowed,
    fetchImpl:async()=>({ok:true,json:()=>{started();return body;}})});
   const result=client.searchSold({}, {city:'Synthetic City'});
   await ready;
   if(change==='logout')session=null;
   if(change==='expired')time=1000;
   if(change==='revoked')session={...session,revoked:true};
   if(change==='permission')session={...session,permissions:[]};
   if(change==='identity')session={...session,accountId:'different-account'};
   if(change==='case')allowed=false;
   release({value:[{ListOfficeName:'SYNTHETIC TEST BROKERAGE',ListingKey:'FICTIONAL-ROW',City:'Synthetic City',MlsStatus:'Sold',
    TransactionType:'For Sale',PropertyType:'Residential Freehold',ClosePrice:450000,
    ListingContractDate:'2026-01-01',CloseDate:'2026-02-01',InternetEntireListingDisplayYN:true}]});
   if(change==='unchanged')assert.equal((await result).listings.length,1);
   else await assert.rejects(result,error=>[401,403].includes(error.status));
  });
 }
}
