// Full loopback HTTP journey against the actual runtime modules. Synthetic
// nonbinding notice, email, CRM and feed only. No process.env credentials used.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash,randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const runtime=process.cwd(),root=process.argv[2];
if(!root||!path.isAbsolute(root)||root===runtime||root.startsWith(runtime+path.sep))throw Error('New absolute private QA directory outside runtime required');
await fs.mkdir(root,{mode:0o700});
const load=name=>import(pathToFileURL(path.join(runtime,'lib',name)));
const [{createVowAccounts},{createPortalHandler,portalCookie},{createVowClient},{createPortalIntake},{acceptLead},{createMemberVowClient}]=await Promise.all(['vow-accounts.mjs','vow-http.mjs','vow-client.mjs','portal-intake.mjs','leads.mjs','vow-member-policy.mjs'].map(load));
const counts={verification:0,event:0,task:0,inbox:0,feed:0};let token,eventBody,taskBody,inboxBody,handler,origin;
let clock=Date.now();
let listingMode="unknown-price";
const syntheticEnv={FUB_API_KEY:'synthetic-not-real',SMTP_HOST:'synthetic.invalid',SMTP_USER:'synthetic',SMTP_PASS:'synthetic-not-real',MAIL_FROM:'synthetic@example.invalid'};
const intake=createPortalIntake({env:syntheticEnv,accept:(raw,options)=>acceptLead(raw,{...options,directory:path.join(root,'leads'),fetcher:async(url,options)=>{
 if(url.includes('/people?'))return Response.json({people:[{id:100,assignedTo:'Synthetic current owner'}]});
 if(url.includes('/tasks?'))return Response.json({tasks:[]});
 if(url.endsWith('/events')){counts.event++;eventBody=JSON.parse(options.body);return Response.json({id:100,assignedTo:'Synthetic current owner',assignedUserId:102},{status:201});}
 if(url.endsWith('/tasks')){counts.task++;taskBody=JSON.parse(options.body);return Response.json({id:101});}
 throw Error('Unexpected mock request');
},sendMail:async body=>{counts.inbox++;inboxBody=body;return {accepted:['info@primebrokerage.ca']};}})});
const text='SYNTHETIC NONBINDING JOURNEY QA ONLY. No live account, listing feed, email, CRM or agreement.';
const termsDigest=createHash('sha256').update(text).digest('hex');
function mount(){
 const accounts=createVowAccounts({now:()=>clock,directory:path.join(root,'accounts'),termsVersion:'SYNTHETIC-ONLY',privacyVersion:'SYNTHETIC-ONLY',termsDigest,consumerAccessApproved:true,allowedEmails:['journey@example.invalid'],
  sendVerification:async message=>{counts.verification++;token=message.token;},deliverVerifiedAccount:intake});
 const soldClient=createVowClient({now:()=>clock,enabled:true,env:{TREB_VOW_TOKEN:'synthetic-not-real'},resolveSession:req=>accounts.resolveSession(portalCookie(req),'sold.search.requested'),fetchImpl:async()=>{
  counts.feed++;return Response.json({value:listingMode==='removed'?[]:[{ListingKey:'SYNTHETIC-ONLY',MlsStatus:'Sold',TransactionType:'For Sale',ClosePrice:listingMode==='unknown-price'?null:465000,ListPrice:500000,City:'Synthetic City',CloseDate:'2026-10-01',ListingContractDate:'2026-09-01',ListOfficeName:'Synthetic Brokerage',InternetEntireListingDisplayYN:listingMode!=='withheld',InternetAddressDisplayYN:false,UnparsedAddress:'SYNTHETIC WITHHELD'}]});
 }});
 handler=createPortalHandler({now:()=>clock,enabled:true,origin,accounts,soldClient,termsText:text,documents:{termsUrl:'/synthetic-terms',privacyUrl:'/synthetic-privacy',serviceIntakeRequired:true}});
}
const server=http.createServer(async(req,res)=>{if(!await handler(req,res,new URL(req.url,origin))){res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;mount();
const post=(route,body,cookie)=>fetch(origin+'/api/portal/'+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
const get=(route,cookie)=>fetch(origin+'/api/portal/'+route,{headers:cookie?{Cookie:cookie}:{}});
try{
 assert.equal((await get('sold?city=Synthetic')).status,401);assert.equal(counts.feed,0);
 const registration={name:'Synthetic Hosted Journey',email:'journey@example.invalid',termsAccepted:true,privacyAccepted:true,bonaFideInterest:true,consumerAttestation:true,relationshipAcknowledged:true,portalServiceAcknowledged:true};
 assert.equal((await post('register',{...registration,email:'outsider@example.invalid'})).status,403);assert.equal(counts.verification,0);
 assert.equal((await post('register',registration)).status,400);assert.equal(counts.verification,0);
 registration.termsReceipt=(await(await post('terms',{})).json()).receipt;
 assert.equal((await post('register',registration)).status,202);assert.equal(counts.verification,1);assert.equal(counts.event,0);
 const password=randomBytes(24).toString('base64url');const verified=await post('verify',{token,password});assert.equal(verified.status,200);let cookie=verified.headers.get('set-cookie').split(';')[0];
 await handler.recoverVerifiedIntakes();assert.equal(counts.event,1);assert.equal(counts.task,1);assert.equal(counts.inbox,1);
 const status=await(await get('status',cookie)).json();assert(status.signedIn&&status.soldAccess&&status.role==='client');
 const search=await get('sold?city=Synthetic%20City',cookie);assert.equal(search.status,200);const sold=(await search.json()).listings[0];assert.equal(sold.soldPrice,null);assert.equal(sold.address,null);assert.equal(sold.listOfficeName,'Synthetic Brokerage');
 // Reconstruct both account and intake engines from disk, as a replacement
 // process does; no invented session is ever sent to a live provider.
 mount();assert((await(await get('status',cookie)).json()).signedIn);await handler.recoverVerifiedIntakes();assert.equal(counts.event,1);assert.equal(counts.inbox,1);
 assert.equal((await post('logout',{},cookie)).status,200);assert.equal((await get('sold?city=Synthetic',cookie)).status,401);
 const login=await post('login',{email:registration.email,password});assert.equal(login.status,200);cookie=login.headers.get('set-cookie').split(';')[0];assert((await(await get('status',cookie)).json()).soldAccess);
 assert.equal((await post('verify',{token,password})).status,401);await handler.recoverVerifiedIntakes();assert.equal(counts.event,1);assert.equal(counts.task,1);assert.equal(counts.inbox,1);
 // Complete forgotten-password recovery through HTTP, including revoked old
 // sessions after replacement and restart. Clock advancement only affects this
 // isolated fixture; no production time or account is changed.
 const oldCookie=cookie;
 clock+=61000;
 registration.termsReceipt=(await(await post('terms',{})).json()).receipt;
 assert.equal((await post('register',registration)).status,202);
 const resetToken=token;
 assert.equal((await post('verify',{token:resetToken,password:'short7!'})).status,400);
 const replacementPassword='Newpass8';
 const reset=await post('verify',{token:resetToken,password:replacementPassword});
 assert.equal(reset.status,200);cookie=reset.headers.get('set-cookie').split(';')[0];
 assert.equal((await get('sold?city=Synthetic',oldCookie)).status,401);
 assert.equal((await post('login',{email:registration.email,password})).status,401);
 assert.equal((await post('verify',{token:resetToken,password:replacementPassword})).status,401);
 mount();
 assert.equal((await get('sold?city=Synthetic',oldCookie)).status,401);
 assert.equal((await get('sold?city=Synthetic',cookie)).status,200);
 assert.equal((await post('login',{email:registration.email,password:replacementPassword})).status,200);
 await handler.recoverVerifiedIntakes();
 assert.equal(counts.event,1);assert.equal(counts.task,1);assert.equal(counts.inbox,1);
 // An expired recovery link must not replace the current working password.
 clock+=61000;
 registration.termsReceipt=(await(await post('terms',{})).json()).receipt;
 assert.equal((await post('register',registration)).status,202);
 clock+=31*60000;
 assert.equal((await post('verify',{token,password:'Another8'})).status,401);
 assert.equal((await post('login',{email:registration.email,password:replacementPassword})).status,200);
 // The same authenticated HTTP search must read provider changes rather than
 // retain a prior result or use asking price when the sale price is absent.
 const freshLogin=await post('login',{email:registration.email,password:replacementPassword});
 cookie=freshLogin.headers.get('set-cookie').split(';')[0];
 listingMode='corrected-price';
 const corrected=await(await get('sold?city=Synthetic',cookie)).json();
 assert.equal(corrected.listings[0].soldPrice,465000);
 listingMode='withheld';
 assert.deepEqual((await(await get('sold?city=Synthetic',cookie)).json()).listings,[]);
 listingMode='removed';
 assert.deepEqual((await(await get('sold?city=Synthetic',cookie)).json()).listings,[]);
 const serialized=JSON.stringify({eventBody,taskBody,inboxBody});assert(!serialized.includes(password));assert(!serialized.includes(token));assert(!serialized.includes('SYNTHETIC WITHHELD'));assert(!serialized.includes('assignedTo'));
 const state=JSON.parse(await fs.readFile(path.join(root,'accounts/accounts.json')));assert(state.intakes[0].done);assert(state.audit.some(e=>e.action==='sold.search.requested'));
 let memberCalls=0;const now=Date.now();const member=createMemberVowClient({enabled:true,env:{TREB_VOW_TOKEN:'synthetic-not-real'},resolveSession:async()=>({accountId:'synthetic-member',verified:true,role:'agent',memberAcknowledgedAt:now-1,expiresAt:now+60000,permissions:['vow:member:residential-service']}),resolveCase:async()=>({accountId:'synthetic-member',activeMember:true,brokerageAuthorized:true,entitlementReference:'synthetic-only',reviewedAt:now-1,expiresAt:now+60000,purpose:'residential-consumer-service',lawfulConsumerRelationship:true,caseId:'synthetic-case',cities:['Synthetic City']}),fetchImpl:async()=>{memberCalls++;return Response.json({value:[]});}});
 await member.searchSold({},{city:'Synthetic City'});await assert.rejects(member.searchSold({},{city:'Unrelated City'}),{status:403});assert.equal(memberCalls,1);
 const proof={verifiedAt:new Date().toISOString(),syntheticOnly:true,actualRuntimeModules:true,loopbackHttp:true,participantAllowlistEnforced:true,memberServiceScopeEnforced:true,registrationAndEmailToken:true,persistentVerifiedSession:true,soldUnknownPriceAndAddressPrivacy:true,existingCrmOwnerPreserved:true,verifiedAccountIntakeAcknowledged:true,reloadedFromDisk:true,logoutAndLogin:true,verificationReplayDenied:true,changedSalePriceAndDisplayRemovalHonored:true,eightCharacterPasswordRecovery:true,oldPasswordAndSessionsRevokedAcrossRestart:true,recoveryDoesNotDuplicateIntake:true,expiredRecoveryLinkCannotReplacePassword:true,noCredentialOrListingLeakInIntake:true,counts,externalCalls:0,mainStoreChanges:0,limitation:'Synthetic loopback acceptance, not public browser, live mail/CRM/feed or consumer approval.'};
 await fs.writeFile(path.join(root,'proof.json'),JSON.stringify(proof,null,2)+'\n',{mode:0o600});console.log(JSON.stringify(proof));
}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
