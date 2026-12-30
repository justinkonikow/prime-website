import test from 'node:test';import assert from 'node:assert/strict';
import {createMemberVowClient} from '../lib/vow-member-policy.mjs';
import {createVowClient} from '../lib/vow-client.mjs';
const agent={accountId:'synthetic-agent',verified:true,role:'agent',memberAcknowledgedAt:1,termsAcceptedAt:1,expiresAt:1000,permissions:['vow:member:residential-service']};
const scope={accountId:agent.accountId,activeMember:true,brokerageAuthorized:true,entitlementReference:'synthetic-document-only',reviewedAt:1,expiresAt:1000,purpose:'residential-consumer-service',lawfulConsumerRelationship:true,caseId:'synthetic-case-only',cities:['Synthetic City']};
const env={TREB_VOW_TOKEN:'synthetic-not-real'};
test('separate Member adapter permits only a current server-resolved residential consumer-service scope',async()=>{
 let calls=0;let requestBody;const req={body:{verified:true,activeMember:true}};
 const client=createMemberVowClient({enabled:true,now:()=>100,env,resolveSession:async request=>{assert.equal(request,req);return agent;},resolveCase:async(request,id)=>{assert.equal(request,req);assert.equal(id,agent.accountId);return scope;},fetchImpl:async(url,options)=>{calls++;requestBody={url,options};return Response.json({value:[]});}});
 assert.deepEqual((await client.searchSold(req,{city:'Synthetic City'})).listings,[]);assert.equal(calls,1);
 const serialized=JSON.stringify(requestBody);for(const value of [scope.caseId,agent.accountId,scope.entitlementReference])assert(!serialized.includes(value));
});
test('Member scope denies inactive/unauthorized/expired/wrong-account/general/commercial/unrelated-market requests before feed access',async()=>{
 let calls=0;
 for(const context of [null,{...scope,accountId:'other'},{...scope,activeMember:false},{...scope,brokerageAuthorized:false},{...scope,entitlementReference:''},{...scope,reviewedAt:101},{...scope,expiresAt:100},{...scope,purpose:'general-research'},{...scope,purpose:'commercial-service'},{...scope,lawfulConsumerRelationship:false},{...scope,caseId:''},{...scope,cities:['Other City']}]){
  const client=createMemberVowClient({enabled:true,now:()=>100,env,resolveSession:async()=>agent,resolveCase:async()=>context,fetchImpl:async()=>{calls++;throw Error('No feed call allowed');}});
  await assert.rejects(client.searchSold({body:scope},{city:'Synthetic City'}),{status:403});
 }
 assert.equal(calls,0);
});
test('Member factory stays disabled by default and consumer/agent permissions never substitute for each other',async()=>{
 const opts={now:()=>100,env,resolveCase:async()=>scope,fetchImpl:async()=>{throw Error('Must not fetch');}};
 await assert.rejects(createMemberVowClient({...opts,resolveSession:async()=>agent}).searchSold({},{city:'Synthetic City'}),{status:503});
 for(const principal of [{...agent,role:'client'},{...agent,permissions:['vow:consumer:sold']}])await assert.rejects(createMemberVowClient({...opts,enabled:true,resolveSession:async()=>principal}).searchSold({},{city:'Synthetic City'}),{status:403});
 await assert.rejects(createVowClient({...opts,enabled:true,resolveSession:async()=>agent}).searchSold({},{city:'Synthetic City'}),{status:403});
 assert.throws(()=>createMemberVowClient({resolveSession:async()=>agent}),/server-owned/);
});
test('consumer terms cannot stand in for a separate Member acknowledgement',async()=>{
 const {memberAcknowledgedAt,...withoutMember}=agent;
 const client=createMemberVowClient({enabled:true,now:()=>100,env,resolveSession:async()=>withoutMember,resolveCase:async()=>scope,fetchImpl:async()=>{throw Error('No feed call permitted');}});
 await assert.rejects(client.searchSold({},{city:'Synthetic City'}),{status:401});
});
test('Member search restricts the provider query and displayed records to residential service scope',async()=>{
 let requestUrl;
 const row={ListOfficeName:'SYNTHETIC TEST BROKERAGE',ListingKey:'SYNTHETIC-ONLY',City:'Synthetic City',MlsStatus:'Sold',TransactionType:'For Sale',InternetEntireListingDisplayYN:true,InternetAddressDisplayYN:false,ListingContractDate:'2026-01-01',ClosePrice:100,ListPrice:200};
 const client=createMemberVowClient({enabled:true,now:()=>100,env,resolveSession:async()=>agent,resolveCase:async()=>scope,fetchImpl:async url=>{requestUrl=url;return Response.json({value:[{...row,PropertyType:'Commercial'},{...row,ListingKey:'SYNTHETIC-RESIDENTIAL',PropertyType:'Residential Freehold'},{...row,ListingKey:'SYNTHETIC-UNKNOWN'}]});}});
 const result=await client.searchSold({},{city:'Synthetic City'});assert.equal(result.listings.length,1);assert.equal(result.listings[0].id,'SYNTHETIC-RESIDENTIAL');assert.equal(result.listings[0].soldPrice,100);const filter=new URL(requestUrl).searchParams.get('$filter');assert(filter.includes("PropertyType eq 'Residential Freehold'"));assert(filter.includes("PropertyType eq 'Residential Condo & Other'"));assert(!filter.includes("PropertyType eq 'Commercial'"));
});
