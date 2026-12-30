import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createHash,createCipheriv,randomBytes,publicEncrypt,constants} from 'node:crypto';
import {retryPending} from '../lib/leads.mjs';
import {createVowAccounts} from '../lib/vow-accounts.mjs';
import {createMemberAccounts} from '../lib/member-accounts.mjs';
import {createKeyPair,snapshotAccounts,restoreAccounts,stageRecovery,snapshotMemberAccounts,stageMemberRecovery,snapshotLeadRecords,stageLeadRecovery,exportAccountAudit,closePortalAccount} from '../scripts/portal-records.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
async function fixture(t){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'prime-records-test-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const directory=path.join(root,'accounts'),privateKeyFile=path.join(root,'separate-private.pem'),publicKeyFile=path.join(root,'public.pem'),output=path.join(root,'encrypted.backup');
 const terms='SYNTHETIC NONBINDING ACCOUNT RECORDS TEST NOTICE.';let token;let now=1000;
 const options={directory,termsVersion:'synthetic-1',privacyVersion:'synthetic-1',termsDigest:hash(terms),now:()=>now,sendVerification:async m=>token=m.token,deliverVerifiedAccount:async()=>{throw Error('synthetic pending intake');}};
 const store=createVowAccounts(options);
 const register=async()=>{const view=await store.recordTermsView(terms);await store.requestVerification({name:'Synthetic Private Name',email:'private@example.invalid',password:'SYNTHETIC-private-password-2026',termsReceipt:view.receipt,termsAccepted:true,privacyAccepted:true,bonaFideInterest:true,consumerAttestation:true,relationshipAcknowledged:true,portalServiceAcknowledged:true});return store.verify(token,'SYNTHETIC-private-password-2026');};
 await register();now+=60001;const session=await register();await store.resolveSession(session.sessionToken,'sold.search.requested');await createKeyPair({privateKeyFile,publicKeyFile});
 return {root,directory,privateKeyFile,publicKeyFile,output,terms,session,options,now,get token(){return token;}};
}
test('key preparation refuses occupied public destination before creating a private key',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'prime-key-path-test-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const privateKeyFile=path.join(root,'private.pem'),publicKeyFile=path.join(root,'public.pem');
 await fs.writeFile(publicKeyFile,'SYNTHETIC EXISTING FILE');
 await assert.rejects(createKeyPair({privateKeyFile,publicKeyFile}));
 assert.equal(await fs.readFile(publicKeyFile,'utf8'),'SYNTHETIC EXISTING FILE');
 await assert.rejects(fs.access(privateKeyFile));
});
test('consumer capture refuses changed account, separate notice or document inventory',async t=>{
 for(const which of ['accounts','notice','documentSet'])await t.test(which,async t=>{
  const f=await fixture(t),notice=path.join(f.root,'separate-privacy.txt'),privacy='SYNTHETIC PRIVACY';await fs.writeFile(notice,privacy);
  const source=which==='accounts'?path.join(f.directory,'accounts.json'):which==='notice'?notice:f.publicKeyFile,originalRead=fs.readFile;let changed=false;
  fs.readFile=async(...args)=>{const bytes=await originalRead(...args);if(args[0]===source&&!changed){changed=true;if(which==='accounts'){const state=JSON.parse(bytes);state.accounts[0].revoked=true;await fs.writeFile(source,JSON.stringify(state));}else if(which==='notice')await fs.writeFile(source,privacy+' changed');else{const text='SYNTHETIC NEW TERMS DOCUMENT';await fs.writeFile(path.join(f.directory,'documents',hash(text)+'.txt'),text);}}return bytes;};
  try{await assert.rejects(snapshotAccounts({...f,noticeFiles:[{file:notice,sha256:hash(privacy)}]}),/changed during capture/);}finally{fs.readFile=originalRead;}
  assert(changed);await assert.rejects(fs.access(f.output));
 });
});
test('consumer capture preserves an existing account writer lock and writes no archive',async t=>{
 const f=await fixture(t),lock=path.join(f.directory,'accounts.json.lock');await fs.mkdir(lock);
 await assert.rejects(snapshotAccounts(f),/Quiesce consumer writes/);await assert.rejects(fs.access(f.output));assert((await fs.stat(lock)).isDirectory());
});
test('encrypted portable snapshot restores exact records/history/pending intake/Terms and retained restricted session',async t=>{
 const f=await fixture(t);const before=await fs.readFile(path.join(f.directory,'accounts.json'));const result=await snapshotAccounts(f);assert.equal(result.encrypted,true);assert.equal(result.files,2);
 const envelope=await fs.readFile(f.output,'utf8');for(const value of ['private@example.invalid','Synthetic Private Name',f.terms,f.session.sessionToken])assert(!envelope.includes(value));
 assert.equal((await fs.stat(f.privateKeyFile)).mode&0o777,0o600);assert.equal((await fs.stat(f.output)).mode&0o777,0o600);
 const restored=path.join(f.root,'new-host-accounts');assert.equal((await restoreAccounts({...f,input:f.output,directory:restored})).hashesVerified,true);
 assert((await fs.readFile(path.join(restored,'accounts.json'))).equals(before));assert((await fs.readFile(path.join(f.directory,'accounts.json'))).equals(before));
 const session=await createVowAccounts({...f.options,directory:restored}).resolveSession(f.session.sessionToken);assert.equal(session.verified,true);assert.deepEqual(session.permissions,[]);
 const state=JSON.parse(before);assert.equal(state.accounts[0].passwordHistory.length,1);assert.equal(state.intakes.length,1);assert.equal(state.intakes[0].done,false);assert.equal(state.accounts[0].consentHistory.length,2);
});
test('wrong key, altered ciphertext and existing restore targets fail without overwriting or creating a restored store',async t=>{
 const f=await fixture(t);await snapshotAccounts(f);const wrong=path.join(f.root,'wrong.key');await createKeyPair({privateKeyFile:wrong,publicKeyFile:path.join(f.root,'wrong-public.pem')});const target=path.join(f.root,'denied');
 await assert.rejects(restoreAccounts({input:f.output,privateKeyFile:wrong,directory:target}));await assert.rejects(fs.access(target));
 const envelope=JSON.parse(await fs.readFile(f.output));const data=Buffer.from(envelope.data,'base64');data[0]^=1;envelope.data=data.toString('base64');const altered=path.join(f.root,'altered');await fs.writeFile(altered,JSON.stringify(envelope));
 await assert.rejects(restoreAccounts({input:altered,privateKeyFile:f.privateKeyFile,directory:target}));await assert.rejects(fs.access(target));
 await fs.mkdir(target);await fs.writeFile(path.join(target,'owner-file'),'preserve');await assert.rejects(restoreAccounts({input:f.output,privateKeyFile:f.privateKeyFile,directory:target}));assert.equal(await fs.readFile(path.join(target,'owner-file'),'utf8'),'preserve');
});
test('validly encrypted unsafe paths and missing referenced Terms are rejected before restore or backup output',async t=>{
 const f=await fixture(t);const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);const wrappedKey=publicEncrypt({key:await fs.readFile(f.publicKeyFile),padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},key);cipher.setAAD(Buffer.from('prime-portal-records-v1'));
 const malicious={format:'prime-portal-records-v1',files:[{path:'../outside',content:Buffer.from('synthetic').toString('base64'),sha256:hash('synthetic')}]};const encrypted=Buffer.concat([cipher.update(JSON.stringify(malicious)),cipher.final()]);
 const input=path.join(f.root,'unsafe');await fs.writeFile(input,JSON.stringify({format:malicious.format,wrappedKey:wrappedKey.toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:encrypted.toString('base64')}));const target=path.join(f.root,'denied');
 await assert.rejects(restoreAccounts({input,privateKeyFile:f.privateKeyFile,directory:target}));await assert.rejects(fs.access(target));
 await fs.rename(path.join(f.directory,'documents'),path.join(f.root,'preserved-documents'));await assert.rejects(snapshotAccounts(f));await assert.rejects(fs.access(f.output));
});
test('audit export records consent and latest 180-day-after-expiry floor without identity, credentials or arbitrary fields',async t=>{
 const f=await fixture(t);const file=path.join(f.directory,'accounts.json');const state=JSON.parse(await fs.readFile(file));state.audit[0].privateDetail='SYNTHETIC-NEVER-EXPORT';state.audit.push({action:'SYNTHETIC-NEVER-EXPORT',at:1000,accountId:state.accounts[0].accountId});await fs.writeFile(file,JSON.stringify(state));const before=await fs.readFile(file);
 const output=path.join(f.root,'audit.json');assert.equal((await exportAccountAudit({directory:f.directory,output,now:f.now})).accounts,1);const exported=await fs.readFile(output,'utf8');
 for(const secret of ['Synthetic Private Name','private@example.invalid',state.accounts[0].password.hash,state.accounts[0].password.salt,f.session.sessionToken,state.sessions[0].tokenHash,'SYNTHETIC-NEVER-EXPORT'])assert(!exported.includes(secret));
 const report=JSON.parse(exported);assert.equal(report.accounts[0].minimumRetentionThrough,state.accounts[0].password.expiresAt+180*86400000);assert.equal(report.accounts[0].consentHistory.length,2);assert.equal(report.unrecognizedAuditEventsOmitted,1);assert.equal(report.automaticDeletionPerformed,false);assert((await fs.readFile(file)).equals(before));
 delete state.accounts[0].password;state.accounts[0].passwordHistory=[];await fs.writeFile(file,JSON.stringify(state));const legacy=path.join(f.root,'legacy-audit.json');await exportAccountAudit({directory:f.directory,output:legacy});assert.equal(JSON.parse(await fs.readFile(legacy)).accounts[0].minimumRetentionThrough,null);
});
test('symlinked source records and mismatched archived document bytes cannot enter a snapshot',async t=>{
 const f=await fixture(t);const accountFile=path.join(f.directory,'accounts.json'),real=path.join(f.root,'preserved.json');await fs.rename(accountFile,real);await fs.symlink(real,accountFile);await assert.rejects(snapshotAccounts(f));await fs.unlink(accountFile);await fs.rename(real,accountFile);
 await fs.writeFile(path.join(f.directory,'documents',hash(f.terms)+'.txt'),'synthetic mismatched bytes');await assert.rejects(snapshotAccounts(f));await assert.rejects(fs.access(f.output));
});
test('recovery staging preserves evidence while old sessions, passwords, challenges and pending sends stay held',async t=>{
 const f=await fixture(t);const live=createVowAccounts(f.options);const receipt=await live.recordTermsView(f.terms);
 await live.requestVerification({name:'Synthetic Recovery',email:'recovery@example.invalid',password:'SYNTHETIC-private-password-2026',termsReceipt:receipt.receipt,termsAccepted:true,privacyAccepted:true,bonaFideInterest:true,consumerAttestation:true,relationshipAcknowledged:true,portalServiceAcknowledged:true});
 assert((await live.login('private@example.invalid','SYNTHETIC-private-password-2026')).sessionToken);
 const unusedReview=await live.recordTermsView(f.terms);
 const before=await fs.readFile(path.join(f.directory,'accounts.json'));const source=JSON.parse(before);await snapshotAccounts(f);
 const target=path.join(f.root,'recovery-stage');const result=await stageRecovery({...f,input:f.output,directory:target,now:f.now});assert.equal(result.activationApproved,false);assert.equal(result.pendingIntakesWithheld,1);
 assert((await fs.readFile(path.join(target,'evidence/accounts.json'))).equals(before));assert((await fs.readFile(path.join(f.directory,'accounts.json'))).equals(before));
 const held=JSON.parse(await fs.readFile(path.join(target,'held/accounts.json')));assert(held.accounts.every(a=>a.revoked));
 for(const key of ['sessions','challenges','reviews','intakes'])assert.deepEqual(held[key],[]);
 assert.deepEqual(held.audit,source.audit);assert.deepEqual(held.accounts[0].password,source.accounts[0].password);assert.deepEqual(held.accounts[0].consentHistory,source.accounts[0].consentHistory);
 let sends=0;const store=createVowAccounts({...f.options,directory:path.join(target,'held'),deliverVerifiedAccount:async()=>{sends++;}});
 assert.equal(await store.resolveSession(f.session.sessionToken),null);
 await assert.rejects(store.login('private@example.invalid','SYNTHETIC-private-password-2026'),{status:403});
 await assert.rejects(store.verify(f.token,'SYNTHETIC-private-password-2026'));
 await assert.rejects(store.requestVerification({name:'Synthetic Recovery',email:'recovery@example.invalid',termsReceipt:unusedReview.receipt,termsAccepted:true,privacyAccepted:true,bonaFideInterest:true,consumerAttestation:true,relationshipAcknowledged:true,portalServiceAcknowledged:true}));
 assert.deepEqual(await store.deliverVerifiedIntakes(),{processed:0});assert.equal(sends,0);
 const report=JSON.parse(await fs.readFile(path.join(target,'recovery-hold.json')));assert.equal(report.sessionsWithheld,source.sessions.length);assert.equal(report.challengesWithheld,1);assert.equal(report.evidenceAccountSha256,hash(before));
});
test('recovery staging refuses tampered archives and existing targets before modifying evidence',async t=>{
 const f=await fixture(t);await snapshotAccounts(f);const target=path.join(f.root,'recovery-stage');await fs.mkdir(target);await fs.writeFile(path.join(target,'preserve'),'owner');
 await assert.rejects(stageRecovery({...f,input:f.output,directory:target}));assert.equal(await fs.readFile(path.join(target,'preserve'),'utf8'),'owner');
 const input=path.join(f.root,'bad.backup');const env=JSON.parse(await fs.readFile(f.output));env.tag=Buffer.alloc(16).toString('base64');await fs.writeFile(input,JSON.stringify(env));const denied=path.join(f.root,'denied-stage');
 await assert.rejects(stageRecovery({...f,input,directory:denied}));await assert.rejects(fs.access(denied));
});
test('operator closure requires a verified request, keeps source history and exports pseudonymous closure evidence',async t=>{
 const f=await fixture(t);const before=await fs.readFile(path.join(f.directory,'accounts.json'));const id=JSON.parse(before).accounts[0].accountId;
 await assert.rejects(closePortalAccount({directory:f.directory,accountId:id}));assert((await fs.readFile(path.join(f.directory,'accounts.json'))).equals(before));
 assert.equal((await closePortalAccount({directory:f.directory,accountId:id,confirmedRequest:true})).closed,true);
 const after=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));assert.equal(after.accounts[0].revoked,true);assert.deepEqual(after.accounts[0].consentHistory,JSON.parse(before).accounts[0].consentHistory);assert.equal(await createVowAccounts(f.options).resolveSession(f.session.sessionToken),null);
 const output=path.join(f.root,'closure-audit.json');await exportAccountAudit({directory:f.directory,output});const report=JSON.parse(await fs.readFile(output,'utf8'));assert(report.audit.some(e=>e.action==='account.closed'));assert(!JSON.stringify(report).includes('private@example.invalid'));assert.equal(report.automaticDeletionPerformed,false);
});

async function memberFixture(t){
 const f=await fixture(t),directory=path.join(f.root,'member-accounts'),scopeFile=path.join(f.root,'private-member-scope.json');let mail;
 const principal={accountId:'synthetic-agent',email:'member-recovery@example.invalid',activeMember:true,brokerageAuthorized:true,entitlementReference:'synthetic-only',reviewedAt:1,expiresAt:9000000000};
 const scope={version:1,principals:[principal],serviceCases:[],acknowledgement:{text:'SYNTHETIC NONBINDING MEMBER NOTICE',version:'synthetic-member-1'}};
 const options={directory,resolvePrincipal:async id=>id===principal.accountId?principal:null,listServiceCases:async()=>[],sendInvitation:async m=>{mail=m;},acknowledgementVersion:scope.acknowledgement.version,now:()=>1000000};
 const store=createMemberAccounts(options),password='Synthetic-member-recovery-123';
 await store.invite(principal.accountId);const session=await store.redeem(mail.token,password,options.acknowledgementVersion);
 await store.invite(principal.accountId);const pendingToken=mail.token;
 await fs.writeFile(scopeFile,JSON.stringify(scope)+'\n');
 return {...f,directory,scopeFile,output:path.join(f.root,'member.backup'),options,principal,scope,password,session,pendingToken};
}
test('Member capture refuses account or scope changes instead of producing a stale archive',async t=>{
 for(const which of ['accounts','scope'])await t.test(which,async t=>{
  const f=await memberFixture(t),source=which==='accounts'?path.join(f.directory,'member-accounts.json'):f.scopeFile;
  const read=fs.readFile.bind(fs);let changed=false;
  fs.readFile=async(...args)=>{const bytes=await read(...args);if(args[0]===source&&!changed){changed=true;const state=JSON.parse(bytes);if(which==='accounts')state.audit.push({action:'synthetic.concurrent.change',at:1000001});else state.principals[0].brokerageAuthorized=false;await fs.writeFile(source,JSON.stringify(state)+'\n');}return bytes;};
  try{await assert.rejects(snapshotMemberAccounts(f),/changed during capture/);}finally{fs.readFile=read;}
  assert(changed);await assert.rejects(fs.access(f.output));
  const after=JSON.parse(await fs.readFile(source));assert(which==='accounts'?after.audit.some(e=>e.action==='synthetic.concurrent.change'):after.principals[0].brokerageAuthorized===false);
 });
});
test('Member capture refuses an existing account writer lock and preserves it',async t=>{
 const f=await memberFixture(t),lock=path.join(f.directory,'member-accounts.json.lock');await fs.mkdir(lock);
 await assert.rejects(snapshotMemberAccounts(f),/Quiesce Member writes/);
 await assert.rejects(fs.access(f.output));assert((await fs.stat(lock)).isDirectory());
});
test('Member recovery archives exact accounts and scope but holds sessions, invitations and old password access',async t=>{
 const f=await memberFixture(t),before=await fs.readFile(path.join(f.directory,'member-accounts.json')),scopeBefore=await fs.readFile(f.scopeFile);
 const result=await snapshotMemberAccounts(f);assert.equal(result.files,2);assert.equal(result.activationApproved,false);
 const envelope=await fs.readFile(f.output,'utf8');for(const value of [f.principal.email,f.scope.acknowledgement.text,f.password,f.pendingToken,f.session.sessionToken])assert(!envelope.includes(value));
 assert.equal((await fs.stat(f.output)).mode&0o777,0o600);
 const target=path.join(f.root,'member-held-stage'),report=await stageMemberRecovery({...f,input:f.output,directory:target});
 assert.equal(report.activationApproved,false);assert.equal(report.sessionsWithheld,1);assert.equal(report.invitationsWithheld,1);assert.equal(report.scopeWithheld,true);
 assert((await fs.readFile(path.join(target,'evidence','member-accounts.json'))).equals(before));assert((await fs.readFile(path.join(target,'evidence','member-scope.json'))).equals(scopeBefore));
 const held=JSON.parse(await fs.readFile(path.join(target,'held','member-accounts.json')));assert.deepEqual(held.audit,JSON.parse(before).audit);assert.equal(held.accounts[0].password.expiresAt,0);assert.deepEqual(held.sessions,[]);assert.deepEqual(held.invitations,[]);
 await assert.rejects(fs.access(path.join(target,'held','member-scope.json')));
 const recovered=createMemberAccounts({...f.options,directory:path.join(target,'held'),sendInvitation:async()=>{throw Error('No sends permitted');}});
 assert.equal(await recovered.resolveSession(f.session.sessionToken),null);await assert.rejects(recovered.login(f.principal.email,f.password),{status:401});await assert.rejects(recovered.redeem(f.pendingToken,f.password,f.options.acknowledgementVersion),{status:403});
 assert((await fs.readFile(path.join(f.directory,'member-accounts.json'))).equals(before));assert((await fs.readFile(f.scopeFile)).equals(scopeBefore));
});
test('Member recovery distinguishes exact accepted notice evidence from stale, unbound or missing evidence',async t=>{
 for(const scenario of ['exact','changed-text','old-version','unbound-version','missing-time'])await t.test(scenario,async t=>{
  const f=await memberFixture(t),source=path.join(f.directory,'member-accounts.json');
  const state=JSON.parse(await fs.readFile(source));
  state.accounts[0].acknowledgementVersion=f.scope.acknowledgement.version+':'+hash(f.scope.acknowledgement.text);
  if(scenario==='changed-text'){f.scope.acknowledgement.text+=' UPDATED';await fs.writeFile(f.scopeFile,JSON.stringify(f.scope));}
  if(scenario==='old-version')state.accounts[0].acknowledgementVersion='older:'+hash(f.scope.acknowledgement.text);
  if(scenario==='unbound-version')state.accounts[0].acknowledgementVersion=f.scope.acknowledgement.version;
  if(scenario==='missing-time')delete state.accounts[0].memberAcknowledgedAt;
  await fs.writeFile(source,JSON.stringify(state));const before=await fs.readFile(source);
  await snapshotMemberAccounts(f);
  const report=await stageMemberRecovery({...f,input:f.output,directory:path.join(f.root,'notice-held')});
  assert.equal(report.acknowledgementsMatched,scenario==='exact'?1:0);
  assert.equal(report.acknowledgementsUnresolved,scenario==='exact'?0:1);
  assert.equal(report.acknowledgementEvidenceComplete,scenario==='exact');
  assert.equal(report.activationApproved,false);assert.equal(report.scopeWithheld,true);
  assert((await fs.readFile(source)).equals(before));
  assert(!JSON.stringify(report).includes(f.principal.email));assert(!JSON.stringify(report).includes(f.scope.acknowledgement.text));
 });
});
test('Member archives fail closed for cross-role restore, tampering, source symlinks and existing recovery targets',async t=>{
 const f=await memberFixture(t);await snapshotMemberAccounts(f);const target=path.join(f.root,'denied-member-stage');
 await assert.rejects(restoreAccounts({...f,input:f.output,directory:target}));await assert.rejects(fs.access(target));
 await snapshotAccounts({...f,directory:path.join(f.root,'accounts'),output:path.join(f.root,'consumer.backup')});
 await assert.rejects(stageMemberRecovery({...f,input:path.join(f.root,'consumer.backup'),directory:target}));await assert.rejects(fs.access(target));
 const env=JSON.parse(await fs.readFile(f.output));env.tag=Buffer.alloc(16).toString('base64');const altered=path.join(f.root,'altered-member.backup');await fs.writeFile(altered,JSON.stringify(env));
 await assert.rejects(stageMemberRecovery({...f,input:altered,directory:target}));await assert.rejects(fs.access(target));
 await fs.mkdir(target);await fs.writeFile(path.join(target,'owner'),'preserve');await assert.rejects(stageMemberRecovery({...f,input:f.output,directory:target}));assert.equal(await fs.readFile(path.join(target,'owner'),'utf8'),'preserve');
 const originalScope=f.scopeFile,linkedScope=path.join(f.root,'linked-scope.json');await fs.symlink(originalScope,linkedScope);
 const output=path.join(f.root,'denied.backup');await assert.rejects(snapshotMemberAccounts({...f,scopeFile:linkedScope,output}));await assert.rejects(fs.access(output));
});

async function leadFixture(t){
 const f=await fixture(t),directory=path.join(f.root,'inquiries');await fs.mkdir(directory);
 const entries=[{id:'synthetic-partial',createdAt:1000,testOnly:false,delivered:false,lead:{name:'Synthetic Inquiry',email:'inquiry@example.invalid'},channels:{crm:{done:true,personId:123},email:{done:false},followup:{done:true,taskId:456}}},{id:'synthetic-complete',createdAt:1000,testOnly:false,delivered:true,redactedAt:2000,channels:{crm:{done:true,personId:234},email:{done:true,messageId:'synthetic'},followup:{done:true,taskId:567}}}];
 for(let i=0;i<entries.length;i++)await fs.writeFile(path.join(directory,hash('synthetic-lead-'+i)+'.json'),JSON.stringify(entries[i])+'\n');
 return {...f,directory,entries,output:path.join(f.root,'inquiries.backup')};
}
test('inquiry archive preserves exact partial/redacted receipts and stages an empty queue with no replay',async t=>{
 const f=await leadFixture(t),names=await fs.readdir(f.directory),originals=await Promise.all(names.map(n=>fs.readFile(path.join(f.directory,n))));
 const result=await snapshotLeadRecords(f);assert.equal(result.files,2);assert.equal(result.pendingReceipts,1);
 const encrypted=await fs.readFile(f.output,'utf8');for(const value of ['inquiry@example.invalid','Synthetic Inquiry','synthetic-partial'])assert(!encrypted.includes(value));assert.equal((await fs.stat(f.output)).mode&0o777,0o600);
 const target=path.join(f.root,'held-inquiries'),report=await stageLeadRecovery({...f,input:f.output,directory:target});assert.equal(report.activationApproved,false);assert.equal(report.pendingReceiptsWithheld,1);assert.equal(report.workingQueueEntries,0);
 for(let i=0;i<names.length;i++){assert((await fs.readFile(path.join(target,'evidence',names[i]))).equals(originals[i]));assert((await fs.readFile(path.join(f.directory,names[i]))).equals(originals[i]));}
 assert.deepEqual(await fs.readdir(path.join(target,'held')),[]);let external=0;
 const retried=await retryPending({directory:path.join(target,'held'),env:{FUB_API_KEY:'synthetic',MAIL_FROM:'synthetic@example.invalid',SMTP_HOST:'synthetic.invalid',SMTP_USER:'synthetic',SMTP_PASS:'synthetic'},fetcher:async()=>{external++;throw Error('No external call');},sendMail:async()=>{external++;throw Error('No external call');}});
 assert.deepEqual(retried,{processed:0,corrupt:0});assert.equal(external,0);
});
test('inquiry archives reject tampering, cross-role input, symlinks, moving-file remnants and existing targets',async t=>{
 const f=await leadFixture(t);await snapshotLeadRecords(f);const target=path.join(f.root,'denied-inquiries');
 await assert.rejects(stageRecovery({...f,input:f.output,directory:target}));await assert.rejects(fs.access(target));
 await snapshotAccounts({...f,directory:path.join(f.root,'accounts'),output:path.join(f.root,'consumer.backup')});await assert.rejects(stageLeadRecovery({...f,input:path.join(f.root,'consumer.backup'),directory:target}));await assert.rejects(fs.access(target));
 const altered=JSON.parse(await fs.readFile(f.output));altered.tag=Buffer.alloc(16).toString('base64');const bad=path.join(f.root,'bad-inquiries.backup');await fs.writeFile(bad,JSON.stringify(altered));await assert.rejects(stageLeadRecovery({...f,input:bad,directory:target}));await assert.rejects(fs.access(target));
 await fs.mkdir(target);await fs.writeFile(path.join(target,'owner'),'preserve');await assert.rejects(stageLeadRecovery({...f,input:f.output,directory:target}));assert.equal(await fs.readFile(path.join(target,'owner'),'utf8'),'preserve');
 const name=(await fs.readdir(f.directory))[0];await fs.rename(path.join(f.directory,name),path.join(f.root,'original-receipt'));await fs.symlink(path.join(f.root,'original-receipt'),path.join(f.directory,name));const denied=path.join(f.root,'denied.backup');await assert.rejects(snapshotLeadRecords({...f,output:denied}));await assert.rejects(fs.access(denied));
 await fs.unlink(path.join(f.directory,name));await fs.rename(path.join(f.root,'original-receipt'),path.join(f.directory,name));await fs.writeFile(path.join(f.directory,'pending.tmp'),'synthetic');await assert.rejects(snapshotLeadRecords({...f,output:denied}));await assert.rejects(fs.access(denied));
});

test('consumer archive includes separately reviewed exact privacy bytes and refuses changed or symlinked notices',async t=>{
 const f=await fixture(t),privacy='SYNTHETIC SEPARATE PRIVACY NOTICE',notice=path.join(f.root,'privacy.txt');await fs.writeFile(notice,privacy);
 const result=await snapshotAccounts({...f,noticeFiles:[{file:notice,sha256:hash(privacy)},{file:notice,sha256:hash(privacy)}]});assert.equal(result.files,3);
 const target=path.join(f.root,'privacy-recovery');await stageRecovery({...f,input:f.output,directory:target});
 for(const area of ['evidence','held'])assert.equal(await fs.readFile(path.join(target,area,'documents',hash(privacy)+'.txt'),'utf8'),privacy);
 assert(!(await fs.readFile(f.output,'utf8')).includes(privacy));
 const denied=path.join(f.root,'wrong-notice.backup');await assert.rejects(snapshotAccounts({...f,output:denied,noticeFiles:[{file:notice,sha256:hash('different')}]}));await assert.rejects(fs.access(denied));
 const linked=path.join(f.root,'linked-privacy.txt');await fs.symlink(notice,linked);await assert.rejects(snapshotAccounts({...f,output:denied,noticeFiles:[{file:linked,sha256:hash(privacy)}]}));await assert.rejects(fs.access(denied));
});
