// Private, local-only review of actual candidate notice bytes. No acceptance.
import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';import http from 'node:http';import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{pathToFileURL}from'node:url';
const release=path.resolve(process.argv[2]||'');if(!process.argv[2])throw Error('Supply prepared release');
const outputs=path.resolve('../../outputs'),plan=JSON.parse(await fs.readFile(path.join(outputs,'prime-consumer-acceptance-plan-2026-10-20.json')));
const sha=v=>createHash('sha256').update(v).digest('hex');
const manifest=JSON.parse(await fs.readFile(path.join(release,'release-manifest.json')));
for(const item of manifest.files)assert.equal(sha(await fs.readFile(path.join(release,item.path))),item.sha256);
const {configuredPortal}=await import(pathToFileURL(path.join(release,'lib/vow-http.mjs')));
const {configuredMember}=await import(pathToFileURL(path.join(release,'lib/member-configuration.mjs')));
const temporary=await fs.mkdtemp(path.join(os.tmpdir(),'prime-pilot-notices-'));let server,externalCalls=0,invitationCalls=0;
const originalFetch=globalThis.fetch;
globalThis.fetch=(url,...rest)=>{if(new URL(url).hostname!=='127.0.0.1'){externalCalls++;throw Error('External request prohibited');}return originalFetch(url,...rest);};
try{
 const notices={};for(const [key,doc]of Object.entries({terms:plan.documents.terms,privacy:plan.documents.privacy,member:plan.memberNoticeReview})){
  const text=await fs.readFile(path.join(outputs,doc.file),'utf8');assert.equal(sha(text),doc.sha256,key+' candidate bytes changed');
  const file=path.join(temporary,key+'.txt');await fs.writeFile(file,text);notices[key]={text,file,sha256:doc.sha256,version:doc.version};
 }
 const env={...plan.reviewConfiguration,PRIME_PORTAL_ENABLED:'1',PORTAL_PRIVATE_TRIAL_APPROVED:'1',PORTAL_ACCOUNT_SERVICE_NOTICE_APPROVED:'1',PORTAL_ACCOUNT_SERVICE_LIVE_APPROVED:'1',PORTAL_TRIAL_EMAILS:'synthetic@example.invalid',VOW_CONSUMER_DISPLAY_APPROVED:'0',PORTAL_DIRECTORY:path.join(temporary,'consumer-records'),PORTAL_LEAD_DIRECTORY:path.join(temporary,'consumer-intake'),LEAD_DIRECTORY:path.join(temporary,'general-intake'),PORTAL_TERMS_FILE:notices.terms.file,PORTAL_PRIVACY_FILE:notices.privacy.file,FUB_API_KEY:'synthetic-not-real',SMTP_HOST:'synthetic.invalid',SMTP_USER:'synthetic',SMTP_PASS:'synthetic-not-real',MAIL_FROM:'synthetic@example.invalid',PORTAL_TERMS_URL:'/api/portal/terms'};
 const scope={version:1,origin:env.PORTAL_BASE_URL,acknowledgement:{text:notices.member.text,version:notices.member.version},principals:[{accountId:'synthetic',email:'synthetic@example.invalid'}],serviceCases:[]};
 const scopeFile=path.join(temporary,'member-scope.json');await fs.writeFile(scopeFile,JSON.stringify(scope));
 const memberEnv={PRIME_PUBLIC:'0',PRIME_TEST_MODE:'1',MEMBER_WORKSPACE_ENABLED:'1',MEMBER_PRIVATE_PILOT_APPROVED:'1',VOW_MEMBER_DISPLAY_APPROVED:'1',MEMBER_VOW_SECRET_STORAGE_APPROVED:'1',MEMBER_DIRECTORY:path.join(temporary,'member-records'),MEMBER_SCOPE_FILE:scopeFile,MEMBER_SCOPE_SHA256:sha(JSON.stringify(scope)),TREB_VOW_TOKEN:'synthetic-not-real',LEAD_DIRECTORY:env.LEAD_DIRECTORY};
 let consumer=configuredPortal(env),member=configuredMember({env:memberEnv,sendInvitation:async()=>{invitationCalls++;throw Error('No invitations permitted');}});
 server=http.createServer(async(req,res)=>{const url=new URL(req.url,'http://localhost');if(await member(req,res,url)||await consumer(req,res,url))return;res.writeHead(404);res.end();});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const status=await(await fetch(base+'/api/portal/status')).json();assert.equal(status.enabled,true);assert.equal(status.signedIn,false);assert.equal(status.soldAccess,false);assert.equal(status.documents.privacySha256,notices.privacy.sha256);
 const privacy=await fetch(base+'/api/portal/privacy');assert.equal(privacy.status,200);assert.equal(sha(await privacy.text()),notices.privacy.sha256);assert.match(privacy.headers.get('content-type'),/text\/plain/);assert.equal(privacy.headers.get('cache-control'),'no-store');assert.equal(privacy.headers.get('x-content-type-options'),'nosniff');
 // Viewing the Terms records only a local review receipt, never agreement.
 const terms=await fetch(base+'/api/portal/terms',{method:'POST',headers:{origin:env.PORTAL_BASE_URL}});assert.equal(terms.status,200);assert.equal(sha((await terms.json()).text),notices.terms.sha256);
 const staff=await(await fetch(base+'/api/member/status')).json();assert.equal(staff.enabled,true);assert.equal(staff.signedIn,false);assert.equal(sha(staff.acknowledgement.text),notices.member.sha256);assert.equal(staff.acknowledgement.version,notices.member.version+':'+notices.member.sha256);
 const records=JSON.parse(await fs.readFile(path.join(env.PORTAL_DIRECTORY,'accounts.json')));assert.equal(records.accounts.length,0);assert.equal(records.challenges.length,0);assert.equal(records.intakes.length,0);
 await fs.writeFile(notices.privacy.file,notices.privacy.text+'\nCHANGED LOCAL FIXTURE');consumer=configuredPortal(env);assert.equal((await(await fetch(base+'/api/portal/status')).json()).enabled,false);assert.equal((await fetch(base+'/api/portal/privacy')).status,503);
 await fs.writeFile(scopeFile,JSON.stringify({...scope,acknowledgement:{...scope.acknowledgement,text:scope.acknowledgement.text+'\nCHANGED LOCAL FIXTURE'}}));member=configuredMember({env:memberEnv,sendInvitation:async()=>{invitationCalls++;throw Error('No sends');}});assert.equal((await(await fetch(base+'/api/member/status')).json()).enabled,false);
 assert.equal(externalCalls,0);assert.equal(invitationCalls,0);
 console.log(JSON.stringify({checkedAt:new Date().toISOString(),release,manifestHashesVerified:manifest.files.length,exactNoticeHashes:Object.fromEntries(Object.entries(notices).map(([k,v])=>[k,v.sha256])),consumerTermsAndPrivacyServedExact:true,memberAcknowledgementServedExact:true,changedPrivacyAndScopeDenied:true,accountsCreated:0,challengesCreated:0,intakesCreated:0,externalCalls,invitationCalls,noticeApprovalsGranted:false,personalAcceptance:false,realAccessGranted:false},null,2));
}finally{globalThis.fetch=originalFetch;if(server)await new Promise(r=>{server.close(r);server.closeAllConnections();});await fs.rm(temporary,{recursive:true,force:true});}
