// No account enrolment, permissions, public endpoint or live access is created.
// Context must come from a trusted server lookup, never JSON/header assertions.
// Agreement3.2 Purpose/Member and4.1 permit bounded Member residential service;
// this does not authorize general/commercial research, AI or redistribution.
import {createVowClient} from './vow-client.mjs';
const text=v=>typeof v==='string'?v.trim():'';
const city=v=>text(v).toLowerCase();
export function createMemberScopeAuthorizer({resolveCase,now=Date.now}) {
 if(typeof resolveCase!=='function')throw Error('A server-owned Member case resolver is required');
 return async(request,session,criteria)=>{
  const scope=await resolveCase(request,session.accountId);
  return !!scope&&scope.accountId===session.accountId&&scope.activeMember===true&&scope.brokerageAuthorized===true&&
   text(scope.entitlementReference).length>0&&text(scope.entitlementReference).length<=200&&
   Number.isFinite(scope.reviewedAt)&&scope.reviewedAt>0&&scope.reviewedAt<=now()&&
   Number.isFinite(scope.expiresAt)&&scope.expiresAt>now()&&
   scope.purpose==='residential-consumer-service'&&scope.lawfulConsumerRelationship===true&&
   text(scope.caseId).length>0&&text(scope.caseId).length<=200&&
   Array.isArray(scope.cities)&&scope.cities.length>0&&scope.cities.length<=100&&
   !!city(criteria?.city)&&scope.cities.some(value=>city(value)===city(criteria.city));
 };
}
export function createMemberVowClient({resolveSession,resolveCase,now=Date.now,...options}) {
 return createVowClient({...options,now,resolveSession,accessMode:'member',
  authorizeMemberContext:createMemberScopeAuthorizer({resolveCase,now})});
}
