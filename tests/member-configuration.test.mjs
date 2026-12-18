import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {createHash} from 'node:crypto';
import {configuredMember} from '../lib/member-configuration.mjs';import {createMemberAccounts} from '../lib/member-accounts.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
async function setup(t){const root=await fs.mkdtemp(path.join(os.tmpdir(),'prime-member-config-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));const scope={version:1,origin:'https://prototype.primebrokerage.ca',acknowledgement:{version:'SYNTHETIC-NONBINDING',text:'Synthetic review only'},principals:[{accountId:'synthetic-member',email:'synthetic@example.invalid',activeMember:true,brokerageAuthorized:true,entitlementReference:'synthetic-only',reviewedAt:1,expiresAt:999999999}],serviceCases:[{accountId:'synthetic-member',caseId:'synthetic-case',purpose:'residential-consumer-service',lawfulConsumerRelationship:true,cities:['Synthetic City'],expiresAt:999999999}]};const file=path.join(root,'scope.json');await fs.writeFile(file,JSON.stringify(scope));const env={MEMBER_WORKSPACE_ENABLED:'1',MEMBER_PRIVATE_PILOT_APPROVED:'1',VOW_MEMBER_DISPLAY_APPROVED:'1',MEMBER_VOW_SECRET_STORAGE_APPROVED:'1',PRIME_PUBLIC:'0',PRIME_TEST_MODE:'1',MEMBER_DIRECTORY:path.join(root,'records'),MEMBER_SCOPE_FILE:file,MEMBER_SCOPE_SHA256:hash(JSON.stringify(scope)),TREB_VOW_TOKEN:'synthetic-only'};return {root,scope,file,env};}
async function request(handler,route,{cookie='',method='GET',body,origin='https://prototype.primebrokerage.ca'}={}){let status,data;const req={url:'/api/member/'+route,method,headers:{origin,cookie},async *[Symbol.asyncIterator](){if(body)yield JSON.stringify(body);}};await handler(req,{writeHead:s=>status=s,setHeader:()=>{},end:value=>data=JSON.parse(value)},new URL(req.url,origin));return {status,data};}
test('configured Member path requires complete exact bounded approvals and isolated persistent records',async t=>{
 const f=await setup(t);let calls=0;const deps={sendInvitation:async()=>{calls++;},fetchImpl:async()=>{calls++;throw Error('No network allowed');},now:()=>1000};
 for(const change of [{MEMBER_WORKSPACE_ENABLED:'0'},{MEMBER_PRIVATE_PILOT_APPROVED:'0'},{VOW_MEMBER_DISPLAY_APPROVED:'0'},{MEMBER_VOW_SECRET_STORAGE_APPROVED:'0'},{PRIME_PUBLIC:'1'},{PRIME_TEST_MODE:'0'},{MEMBER_SCOPE_SHA256:'0'.repeat(64)},{MEMBER_DIRECTORY:process.cwd()},{PORTAL_DIRECTORY:f.env.MEMBER_DIRECTORY},{LEAD_DIRECTORY:path.join(f.env.MEMBER_DIRECTORY,'outbox')},{MEMBER_SCOPE_FILE:path.join(process.cwd(),'package.json')},{TREB_VOW_TOKEN:''}]){
  const handler=configuredMember({...deps,env:{...f.env,...change}});assert.deepEqual((await request(handler,'status')).data,{enabled:false,signedIn:false});assert.equal((await request(handler,'sold?city=Synthetic')).status,503);
 }
 const handler=configuredMember({...deps,env:f.env});assert.equal((await request(handler,'status')).data.enabled,true);assert.equal(calls,0);await assert.rejects(fs.access(f.env.MEMBER_DIRECTORY));
});
test('configured Member session uses exact private source and stops when the reviewed scope changes',async t=>{
 const f=await setup(t);let invitation,calls=0;const version=f.scope.acknowledgement.version+':'+hash(f.scope.acknowledgement.text);
 const engine=createMemberAccounts({directory:f.env.MEMBER_DIRECTORY,resolvePrincipal:async()=>f.scope.principals[0],listServiceCases:async()=>f.scope.serviceCases,sendInvitation:async m=>invitation=m.token,acknowledgementVersion:version,now:()=>1000});await engine.invite('synthetic-member');const auth=await engine.redeem(invitation,'Synthetic-only-password-123',version);
 const handler=configuredMember({env:f.env,sendInvitation:async()=>{throw Error('No mail permitted');},fetchImpl:async()=>{calls++;return Response.json({value:[]});},now:()=>1000});const cookie='prime_member_session='+auth.sessionToken;
 assert.equal((await request(handler,'sold?caseId=synthetic-case&city=Synthetic%20City',{cookie})).status,200);assert.equal(calls,1);
 await fs.writeFile(f.file,JSON.stringify({...f.scope,principals:[]}));assert.equal((await request(handler,'sold?caseId=synthetic-case&city=Synthetic%20City',{cookie})).status,503);assert.equal(calls,1);
 const disabled=configuredMember({env:f.env,sendInvitation:async()=>{}});assert.equal((await request(disabled,'status')).data.enabled,false);
});
test('ambiguous principal/case identities and unregistered destinations cannot configure Member access',async t=>{
 const f=await setup(t);for(const change of [{origin:'https://other.invalid'},{principals:[f.scope.principals[0],f.scope.principals[0]]},{serviceCases:[f.scope.serviceCases[0],f.scope.serviceCases[0]]}]){
  const bytes=JSON.stringify({...f.scope,...change});await fs.writeFile(f.file,bytes);const handler=configuredMember({env:{...f.env,MEMBER_SCOPE_SHA256:hash(bytes)},sendInvitation:async()=>{throw Error('No mail allowed');}});assert.equal((await request(handler,'status')).data.enabled,false);
 }
});
test('public mode cannot convert Member pilot approval into production access; exact reviewed origin remains required',async t=>{
 const f=await setup(t);let calls=0;
 const bytes=JSON.stringify({...f.scope,origin:'https://primebrokerage.ca'});await fs.writeFile(f.file,bytes);
 const approved={...f.env,PRIME_PUBLIC:'1',PRIME_TEST_MODE:'0',MEMBER_BASE_URL:'https://primebrokerage.ca',MEMBER_SCOPE_SHA256:hash(bytes),MEMBER_PUBLIC_RELEASE_APPROVED:'1',MEMBER_PUBLIC_ORIGIN_APPROVED:'1'};
 const deps={sendInvitation:async()=>{calls++;},fetchImpl:async()=>{calls++;throw Error('No network allowed');},now:()=>1000};
 for(const change of [{MEMBER_PUBLIC_RELEASE_APPROVED:'0'},{MEMBER_PUBLIC_ORIGIN_APPROVED:'0'},{MEMBER_BASE_URL:''},{MEMBER_BASE_URL:'https://other.invalid'},{MEMBER_BASE_URL:'https://primebrokerage.ca/path'},{MEMBER_BASE_URL:'https://user@primebrokerage.ca'},{MEMBER_BASE_URL:'https://www.primebrokerage.ca'},{VOW_MEMBER_DISPLAY_APPROVED:'0'},{MEMBER_VOW_SECRET_STORAGE_APPROVED:'0'}]){
  assert.equal((await request(configuredMember({...deps,env:{...approved,...change}}),'status')).data.enabled,false);
 }
 // Only synthetic configuration is activated in this isolated handler.
 const handler=configuredMember({...deps,env:approved});const status=await request(handler,'status');
 assert.equal(status.data.enabled,true);assert.equal(status.data.signedIn,false);assert.equal(calls,0);
 assert.equal((await request(handler,'login',{method:'POST',body:{},origin:'https://prototype.primebrokerage.ca'})).status,403);
 assert.equal((await request(handler,'invite',{method:'POST',body:{},origin:'https://primebrokerage.ca'})).status,404);
 const changed=JSON.stringify(f.scope);await fs.writeFile(f.file,changed);
 assert.equal((await request(configuredMember({...deps,env:{...approved,MEMBER_SCOPE_SHA256:hash(changed)}}),'status')).data.enabled,false);
 assert.equal(calls,0);
});

test('operator invitation requires confirmation, exact recipient, current assigned case and all runtime approvals',async t=>{
 const {inviteConfiguredMember}=await import('../lib/member-configuration.mjs');
 const f=await setup(t);let messages=[];
 const options={env:f.env,sendInvitation:async m=>messages.push(m),now:()=>1000,accountId:'synthetic-member',expectedEmail:'synthetic@example.invalid',confirmedInvitation:true};
 for(const change of [{confirmedInvitation:false},{accountId:'unknown'},{expectedEmail:'different@example.invalid'},{env:{...f.env,MEMBER_PRIVATE_PILOT_APPROVED:'0'}},{env:{...f.env,MEMBER_VOW_SECRET_STORAGE_APPROVED:'0'}}])await assert.rejects(inviteConfiguredMember({...options,...change}));
 assert.equal(messages.length,0);await assert.rejects(fs.access(f.env.MEMBER_DIRECTORY));
 const noCase=JSON.stringify({...f.scope,serviceCases:[]});await fs.writeFile(f.file,noCase);
 await assert.rejects(inviteConfiguredMember({...options,env:{...f.env,MEMBER_SCOPE_SHA256:hash(noCase)}}),/assigned residential/);
 assert.equal(messages.length,0);
 await fs.writeFile(f.file,JSON.stringify(f.scope));
 const result=await inviteConfiguredMember(options);assert.deepEqual(result,{invited:true});assert.equal(messages.length,1);assert.equal(messages[0].email,'synthetic@example.invalid');assert(!JSON.stringify(result).includes(messages[0].token));
 const handler=configuredMember({env:f.env,sendInvitation:async()=>{throw Error('No startup mail');},now:()=>1000});
 const version=f.scope.acknowledgement.version+':'+hash(f.scope.acknowledgement.text);
 assert.equal((await request(handler,'redeem',{method:'POST',body:{token:messages[0].token,password:'Synthetic-only-password-123',acknowledgementVersion:version}})).status,200);
 assert.equal((await request(handler,'invite',{method:'POST',body:{accountId:'synthetic-member'}})).status,404);
});

test('operator invitation denies changed source and failed sender leaves no usable invitation',async t=>{
 const {inviteConfiguredMember}=await import('../lib/member-configuration.mjs');
 const f=await setup(t);let token,sends=0;
 const options={env:f.env,sendInvitation:async m=>{sends++;token=m.token;throw Error('Synthetic sender failure');},now:()=>1000,accountId:'synthetic-member',expectedEmail:'synthetic@example.invalid',confirmedInvitation:true};
 await fs.writeFile(f.file,JSON.stringify({...f.scope,principals:[]}));await assert.rejects(inviteConfiguredMember(options),/configuration is unavailable/);assert.equal(sends,0);
 await fs.writeFile(f.file,JSON.stringify(f.scope));await assert.rejects(inviteConfiguredMember(options),/could not be sent/);assert.equal(sends,1);
 const stored=JSON.parse(await fs.readFile(path.join(f.env.MEMBER_DIRECTORY,'member-accounts.json'),'utf8'));assert.equal(stored.invitations.length,0);assert(!JSON.stringify(stored).includes(token));
});
