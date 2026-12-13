import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import http from 'node:http';
import {createMemberAccounts} from '../lib/member-accounts.mjs';import {createMemberHandler} from '../lib/member-http.mjs';
async function fixture(t){const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-member-test-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));let time=1000000,mail;
 const p={accountId:'synthetic-agent',email:'synthetic@example.invalid',activeMember:true,brokerageAuthorized:true,entitlementReference:'synthetic-only',reviewedAt:1,expiresAt:9000000000};
 const c={accountId:p.accountId,caseId:'synthetic-case',purpose:'residential-consumer-service',lawfulConsumerRelationship:true,cities:['Synthetic City'],expiresAt:p.expiresAt};
 const opts={directory,resolvePrincipal:async id=>id===p.accountId?p:null,listServiceCases:async()=>[c],sendInvitation:async value=>{mail=value;},acknowledgementVersion:'SYNTHETIC-NONBINDING',now:()=>time};
 return {directory,p,c,opts,accounts:createMemberAccounts(opts),mail:()=>mail,advance:ms=>time+=ms};}
const password='Synthe8!'; // Exactly eight characters: exercise the new lower boundary throughout.
test('Member invitation, independent acknowledgement, persistent session and live roster/case removal',async t=>{
 const f=await fixture(t),a=f.accounts;assert.deepEqual(await a.invite(f.p.accountId),{invited:true});
 await assert.rejects(a.redeem(f.mail().token,password,'consumer-terms'),{status:400});
 await assert.rejects(a.redeem(f.mail().token,'seven77',f.opts.acknowledgementVersion),{status:400});
 const auth=await a.redeem(f.mail().token,password,f.opts.acknowledgementVersion);await assert.rejects(a.redeem(f.mail().token,password,f.opts.acknowledgementVersion),{status:403});
 const reload=createMemberAccounts(f.opts),session=await reload.resolveSession(auth.sessionToken);assert.equal(session.role,'agent');assert.equal(session.termsAcceptedAt,undefined);assert(session.memberAcknowledgedAt);assert.deepEqual(session.permissions,['vow:member:residential-service']);
 assert.equal((await reload.listCases(session.accountId)).length,1);f.c.lawfulConsumerRelationship=false;assert.equal((await reload.listCases(session.accountId)).length,0);
 f.p.activeMember=false;assert.equal(await reload.resolveSession(auth.sessionToken),null);await assert.rejects(reload.login(f.p.email,password),{status:401});
 const state=await fs.readFile(path.join(f.directory,'member-accounts.json'),'utf8');assert(!state.includes(password));assert(!state.includes(auth.sessionToken));assert(!state.includes(f.mail().token));
});
test('Member sessions expire after idle hour, logout and changed acknowledgement; mail failure cannot redeem',async t=>{
 const f=await fixture(t),a=f.accounts;await a.invite(f.p.accountId);const auth=await a.redeem(f.mail().token,password,f.opts.acknowledgementVersion);
 f.advance(3600000);assert.equal(await a.resolveSession(auth.sessionToken),null);
 const next=await a.login(f.p.email,password);await a.logout(next.sessionToken);assert.equal(await a.resolveSession(next.sessionToken),null);
 const changed=createMemberAccounts({...f.opts,acknowledgementVersion:'CHANGED'});await assert.rejects(changed.login(f.p.email,password),{status:401});
 let failed;const broken=createMemberAccounts({...f.opts,sendInvitation:async m=>{failed=m.token;throw Error('synthetic');}});await assert.rejects(broken.invite(f.p.accountId),{status:503});await assert.rejects(a.redeem(failed,password,f.opts.acknowledgementVersion),{status:403});
});
test('actual Member HTTP journey keeps consumer cookies, unassigned cases and browser role assertions outside access',async t=>{
 const f=await fixture(t);let calls=0;
 const handler=createMemberHandler({enabled:true,accounts:f.accounts,origin:'https://synthetic.example.invalid',acknowledgement:{version:f.opts.acknowledgementVersion,text:'Synthetic acknowledgement only'},env:{TREB_VOW_TOKEN:'synthetic-only'},now:f.opts.now,fetchImpl:async()=>{calls++;return Response.json({value:[]});}});
 const server=http.createServer((req,res)=>handler(req,res,new URL(req.url,'https://synthetic.example.invalid')).then(handled=>{if(!handled){res.writeHead(404);res.end();}}));await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const base='http://127.0.0.1:'+server.address().port;
 const post=(route,data,headers={})=>fetch(base+'/api/member/'+route,{method:'POST',headers:{origin:'https://synthetic.example.invalid','Content-Type':'application/json',...headers},body:JSON.stringify(data)});
 assert.equal((await post('invite',{accountId:f.p.accountId})).status,404);await f.accounts.invite(f.p.accountId);
 assert.equal((await post('redeem',{token:f.mail().token,password,acknowledgementVersion:f.opts.acknowledgementVersion},{origin:'https://other.invalid'})).status,403);
 const response=await post('redeem',{token:f.mail().token,password,acknowledgementVersion:f.opts.acknowledgementVersion});assert.equal(response.status,200);const cookie=response.headers.get('set-cookie');assert(cookie.includes('Secure; SameSite=Strict'));const headers={cookie:cookie.split(';')[0]};
 assert.equal((await fetch(base+'/api/member/cases',{headers})).status,200);
 assert.equal((await fetch(base+'/api/member/sold?city=Synthetic%20City&caseId=synthetic-case',{headers})).status,200);assert.equal(calls,1);
 for(const suffix of ['city=Other&caseId=synthetic-case','city=Synthetic%20City&caseId=other','city=Synthetic%20City&activeMember=true'])assert.equal((await fetch(base+'/api/member/sold?'+suffix,{headers})).status,403);
 assert.equal((await fetch(base+'/api/member/cases',{headers:{cookie:headers.cookie.replace('prime_member_session','prime_portal_session')}})).status,401);
 f.c.expiresAt=1;assert.equal((await fetch(base+'/api/member/sold?city=Synthetic%20City&caseId=synthetic-case',{headers})).status,403);assert.equal(calls,1);
 await post('logout',{},headers);assert.equal((await fetch(base+'/api/member/cases',{headers})).status,401);
});
test('Member handler is disabled by default and refuses incomplete activation dependencies',async()=>{
 assert.throws(()=>createMemberHandler({enabled:true}),/dependencies/);let status;
 await createMemberHandler()({url:'/api/member/status',method:'GET'}, {writeHead:s=>status=s,end:()=>{}},new URL('https://example.invalid/api/member/status'));assert.equal(status,200);
});
test('simultaneous invitation redemption yields one session; re-invitation rotates old password and sessions',async t=>{
 const f=await fixture(t),a=f.accounts;await a.invite(f.p.accountId);const first=await Promise.allSettled([a.redeem(f.mail().token,password,f.opts.acknowledgementVersion),a.redeem(f.mail().token,password,f.opts.acknowledgementVersion)]);assert.equal(first.filter(r=>r.status==='fulfilled').length,1);const old=first.find(r=>r.status==='fulfilled').value;
 await a.invite(f.p.accountId);const next=await a.redeem(f.mail().token,password+'-new',f.opts.acknowledgementVersion);assert.equal(await a.resolveSession(old.sessionToken),null);await assert.rejects(a.login(f.p.email,password),{status:401});assert(await a.resolveSession(next.sessionToken));
});
test('expired invitations and changed roster email deny redemption; corrupt Member store is preserved',async t=>{
 const f=await fixture(t);await f.accounts.invite(f.p.accountId);f.advance(30*60000);await assert.rejects(f.accounts.redeem(f.mail().token,password,f.opts.acknowledgementVersion),{status:403});
 await f.accounts.invite(f.p.accountId);f.p.email='changed@example.invalid';await assert.rejects(f.accounts.redeem(f.mail().token,password,f.opts.acknowledgementVersion),{status:403});
 const filename=path.join(f.directory,'member-accounts.json');await fs.writeFile(filename,'synthetic damaged store');await assert.rejects(f.accounts.login(f.p.email,password),{status:503});assert.equal(await fs.readFile(filename,'utf8'),'synthetic damaged store');
});
test('Member failed-login limit persists across restart and releases at the exact hold boundary',async t=>{
 const f=await fixture(t);await f.accounts.invite(f.p.accountId);await f.accounts.redeem(f.mail().token,password,f.opts.acknowledgementVersion);
 for(let i=0;i<5;i++)await assert.rejects(createMemberAccounts(f.opts).login(f.p.email,'Synthetic-wrong-password'),{status:401});
 const filename=path.join(f.directory,'member-accounts.json'),state=JSON.parse(await fs.readFile(filename));
 assert.equal(state.accounts[0].failedLogins,0);assert.equal(state.accounts[0].lockedUntil,1000000+15*60000);
 assert.equal(state.audit.filter(e=>e.action==='member.login.denied').length,5);
 await assert.rejects(createMemberAccounts(f.opts).login(f.p.email,password),{status:401});
 f.advance(15*60000-1);await assert.rejects(createMemberAccounts(f.opts).login(f.p.email,password),{status:401});
 f.advance(1);const login=await createMemberAccounts(f.opts).login(f.p.email,password);assert(await f.accounts.resolveSession(login.sessionToken));
 const after=JSON.parse(await fs.readFile(filename));assert.equal(after.accounts[0].lockedUntil,0);assert.equal(after.accounts[0].failedLogins,0);
 assert(!JSON.stringify(after).includes('Synthetic-wrong-password'));
});
test('successful Member sign-in resets partial failures; credential replacement clears an old hold',async t=>{
 const f=await fixture(t),a=f.accounts;await a.invite(f.p.accountId);await a.redeem(f.mail().token,password,f.opts.acknowledgementVersion);
 for(let i=0;i<4;i++)await assert.rejects(a.login(f.p.email,'Synthetic-wrong-password'),{status:401});
 await a.login(f.p.email,password);
 for(let i=0;i<4;i++)await assert.rejects(a.login(f.p.email,'Synthetic-wrong-password'),{status:401});
 await a.login(f.p.email,password);
 for(let i=0;i<5;i++)await assert.rejects(a.login(f.p.email,'Synthetic-wrong-password'),{status:401});
 await a.invite(f.p.accountId);const auth=await a.redeem(f.mail().token,password+'-replacement',f.opts.acknowledgementVersion);
 assert(await a.resolveSession(auth.sessionToken));await a.login(f.p.email,password+'-replacement');
});
test('unknown or malformed Member credentials deny generically without creating accounts',async t=>{
 const f=await fixture(t);await assert.rejects(f.accounts.login('unknown@example.invalid',password),{status:401});
 await f.accounts.invite(f.p.accountId);await f.accounts.redeem(f.mail().token,password,f.opts.acknowledgementVersion);
 const filename=path.join(f.directory,'member-accounts.json'),state=JSON.parse(await fs.readFile(filename));delete state.accounts[0].password;
 await fs.writeFile(filename,JSON.stringify(state));await assert.rejects(f.accounts.login(f.p.email,password),{status:401});
 assert.equal(JSON.parse(await fs.readFile(filename)).accounts.length,1);
});
