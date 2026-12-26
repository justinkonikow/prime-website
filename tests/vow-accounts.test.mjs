import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createVowAccounts } from '../lib/vow-accounts.mjs';
import { createVowClient } from '../lib/vow-client.mjs';

const registration = {name:'Synthetic Portal Test',email:'synthetic@example.invalid',password:'SYNTHETIC-test-password-2026',termsAccepted:true,privacyAccepted:true,bonaFideInterest:true,consumerAttestation:true,relationshipAcknowledged:true,role:'agent'};
async function request(store,input) {const {receipt}=await store.recordTermsView('SYNTHETIC nonbinding account terms for isolated tests only.');return store.requestVerification({...input,termsReceipt:receipt});}
async function fixture(t, extra={}) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(),'prime-vow-account-test-'));
  t.after(() => fs.rm(directory,{recursive:true,force:true}));
  const sent = [];
  let time = 1000;
  const options = {directory,termsVersion:'test-terms-1',termsDigest:'b5f849ad13c5ae9650df0fb11933c43aa857b9502ee1464e57f371942a69087d',privacyVersion:'test-privacy-1',now:() => time,
    sendVerification:async message => sent.push(message),...extra};
  return {directory,sent,options,store:createVowAccounts(options),advance:n => {time+=n;}};
}
test('verification requires emailed token, persists through a new store, hashes tokens and never grants requested staff role',async t => {
  const f = await fixture(t);
  assert.deepEqual(await request(f.store,registration),{accepted:true});
  assert.equal(await f.store.resolveSession('verified:true'),null);
  assert.equal(f.sent.length,1);
  const result = await f.store.verify(f.sent[0].token,"SYNTHETIC-test-password-2026");
  const account = await createVowAccounts(f.options).resolveSession(result.sessionToken);
  assert.equal(account.role,'client');
  assert.deepEqual(account.permissions,[]);
  const saved = await fs.readFile(path.join(f.directory,'accounts.json'),'utf8');
  assert(!saved.includes(result.sessionToken));
  assert(!saved.includes(f.sent[0].token));
  const child = await promisify(execFile)(process.execPath, ['--input-type=module','-e', `
    import {createVowAccounts} from ${JSON.stringify(new URL('../lib/vow-accounts.mjs', import.meta.url).href)};
    const store=createVowAccounts({directory:process.env.TEST_DIRECTORY,termsVersion:'test-terms-1',termsDigest:'b5f849ad13c5ae9650df0fb11933c43aa857b9502ee1464e57f371942a69087d',privacyVersion:'test-privacy-1',now:()=>1000,sendVerification:async()=>{}});
    const account=await store.resolveSession(process.env.TEST_SESSION);
    console.log(JSON.stringify({verified:account?.verified,role:account?.role,permissions:account?.permissions}));
  `], {env:{...process.env,TEST_DIRECTORY:f.directory,TEST_SESSION:result.sessionToken}});
  assert.deepEqual(JSON.parse(child.stdout),{verified:true,role:'client',permissions:[]});
  await assert.rejects(f.store.verify(f.sent[0].token,"SYNTHETIC-test-password-2026"),{status:401});
});
test('simultaneous token redemption yields only one session and logout revokes it after restart',async t => {
  const f = await fixture(t);
  await request(f.store,registration);
  const results = await Promise.allSettled([f.store.verify(f.sent[0].token,"SYNTHETIC-test-password-2026"),createVowAccounts(f.options).verify(f.sent[0].token,"SYNTHETIC-test-password-2026")]);
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  const token = results.find(r=>r.status==='fulfilled').value.sessionToken;
  await f.store.logout(token);
  assert.equal(await createVowAccounts(f.options).resolveSession(token),null);
});
test('expired links, expired sessions and changed document versions cannot authorize feed access',async t => {
  const f = await fixture(t,{tokenLifetime:100,sessionLifetime:200});
  await request(f.store,registration);
  f.advance(101);
  await assert.rejects(f.store.verify(f.sent[0].token,"SYNTHETIC-test-password-2026"),{status:401});
  await request(f.store,registration);
  const result = await f.store.verify(f.sent[1].token,"SYNTHETIC-test-password-2026");
  assert.equal(await createVowAccounts({...f.options,termsVersion:'test-terms-2'}).resolveSession(result.sessionToken),null);
  f.advance(201);
  assert.equal(await f.store.resolveSession(result.sessionToken),null);
});
test('consent, failed delivery and resend cooldown have no fake verification or duplicate mail',async t => {
  const f = await fixture(t);
  await assert.rejects(request(f.store,{...registration,termsAccepted:false}),{status:400});
  await request(f.store,registration);
  await request(f.store,registration);
  assert.equal(f.sent.length,1);
  f.advance(60001);
  const broken = createVowAccounts({...f.options,sendVerification:async () => {throw Error('mock failure');}});
  await assert.rejects(request(broken,registration),{status:503});
  const state = JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));
  assert.equal(state.challenges.length,0);
  assert.equal(state.accounts.length,0);
});
test('corrupt storage is preserved and does not silently reset accounts',async t => {
  const f = await fixture(t);
  await fs.writeFile(path.join(f.directory,'accounts.json'),'broken');
  await assert.rejects(request(f.store,registration),{status:503});
  assert.equal(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'),'broken');
  assert.equal(f.sent.length,0);
});
test('persisted account resolver integrates with sold adapter while permission remains an explicit separate gate',async t => {
  const f = await fixture(t);
  await request(f.store,registration);
  const {sessionToken} = await f.store.verify(f.sent[0].token,"SYNTHETIC-test-password-2026");
  let calls=0;
  const options={enabled:true,resolveSession:request=>f.store.resolveSession(request.cookie),now:f.options.now,
    env:{TREB_VOW_TOKEN:'synthetic-not-real'},fetchImpl:async()=>{calls++;return {ok:true,json:async()=>({value:[]})};}};
  await assert.rejects(createVowClient(options).searchSold({cookie:sessionToken},{city:'Synthetic City'}),{status:403});
  assert.equal(calls,0);
  const approved=createVowAccounts({...f.options,consumerAccessApproved:true});
  const result=await createVowClient({...options,resolveSession:request=>approved.resolveSession(request.cookie)}).searchSold({cookie:sessionToken},{city:'Synthetic City'});
  assert.deepEqual(result.listings,[]);
  assert.equal(calls,1);
});

test('inactivity expires independently of absolute session life and records durable activity without secrets',async t => {
  const f=await fixture(t,{inactivityLifetime:100,sessionLifetime:1000});
  await request(f.store,registration);
  const {sessionToken}=await f.store.verify(f.sent[0].token,"SYNTHETIC-test-password-2026");
  const first=await f.store.resolveSession(sessionToken,'sold.search.requested');
  f.advance(99);
  assert(await createVowAccounts(f.options).resolveSession(sessionToken));
  f.advance(100);
  assert.equal(await createVowAccounts(f.options).resolveSession(sessionToken),null);
  assert.equal(await f.store.resolveSession(sessionToken),null);
  const state=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));
  assert.equal(state.sessions.length,0);
  assert.deepEqual(state.audit.map(e=>e.action),['account.verified','password.renewed','session.started','sold.search.requested','session.access','session.expired']);
  assert(state.audit.every(e=>e.accountId===first.accountId));
  assert.equal(state.audit.at(-1).reason,'inactivity');
  const serialized=JSON.stringify(state.audit);
  for(const secret of [sessionToken,f.sent[0].token,registration.email,registration.name])assert(!serialized.includes(secret));
  assert.equal(new Set(state.audit.map(e=>e.eventId)).size,state.audit.length);
});
test('legacy sessions need reauthentication while account and audit history survive migration',async t => {
  const f=await fixture(t);
  await request(f.store,registration);
  const {sessionToken}=await f.store.verify(f.sent[0].token,"SYNTHETIC-test-password-2026");
  const file=path.join(f.directory,'accounts.json');
  const state=JSON.parse(await fs.readFile(file,'utf8'));
  const original=state.accounts[0];
  delete state.audit;
  delete state.sessions[0].lastSeenAt;
  await fs.writeFile(file,JSON.stringify(state));
  assert.equal(await createVowAccounts(f.options).resolveSession(sessionToken),null);
  const migrated=JSON.parse(await fs.readFile(file,'utf8'));
  assert.deepEqual(migrated.accounts[0],original);
  assert.equal(migrated.audit[0].action,'session.expired');
  assert.equal(migrated.sessions.length,0);
});
test('invalid audit storage blocks access and is preserved rather than silently cleared',async t => {
  const f=await fixture(t);
  await request(f.store,registration);
  const {sessionToken}=await f.store.verify(f.sent[0].token,"SYNTHETIC-test-password-2026");
  const file=path.join(f.directory,'accounts.json');
  const state=JSON.parse(await fs.readFile(file,'utf8'));state.audit='broken';
  const broken=JSON.stringify(state);await fs.writeFile(file,broken);
  await assert.rejects(f.store.resolveSession(sessionToken),{status:503});
  assert.equal(await fs.readFile(file,'utf8'),broken);
});

test('password verification is required and persisted hashes support email-username login after restart',async t => {
  const f=await fixture(t);
  await request(f.store,registration);
  for(const password of [undefined,'short','1234567','        ','x'.repeat(129)])
    await assert.rejects(f.store.verify(f.sent[0].token,password),{status:400});
  const password='testpass'; // Eight-character consumer minimum; synthetic only.
  const {sessionToken}=await f.store.verify(f.sent[0].token,password);
  await f.store.logout(sessionToken);
  const result=await createVowAccounts(f.options).login(registration.email.toUpperCase(),password);
  assert(await f.store.resolveSession(result.sessionToken));
  const saved=await fs.readFile(path.join(f.directory,'accounts.json'),'utf8');
  assert(!saved.includes(password));assert(!saved.includes(result.sessionToken));
  const state=JSON.parse(saved);assert.equal(state.accounts[0].username,registration.email);
  assert.equal(state.accounts[0].password.expiresAt-state.accounts[0].password.createdAt,90*86400000);
});
test('90-day renewal gates login and rotates credentials, revokes sessions and retains prior password records',async t => {
  const f=await fixture(t,{sessionLifetime:100*86400000});
  const oldPassword='SYNTHETIC-password-old-2026';const newPassword='SYNTHETIC-password-new-2026';
  await request(f.store,registration);
  const first=await f.store.verify(f.sent[0].token,oldPassword);
  f.advance(90*86400000);
  await assert.rejects(f.store.login(registration.email,oldPassword),{status:403});
  assert.equal(await f.store.resolveSession(first.sessionToken),null);
  await request(f.store,registration);
  const renewed=await f.store.verify(f.sent[1].token,newPassword);
  assert(await f.store.resolveSession(renewed.sessionToken));
  await assert.rejects(f.store.login(registration.email,oldPassword),{status:401});
  assert(await f.store.login(registration.email,newPassword));
  f.advance(60001);await request(f.store,registration);
  await f.store.verify(f.sent[2].token,'SYNTHETIC-password-third-2026');
  assert.equal(await f.store.resolveSession(renewed.sessionToken),null);
  const state=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));
  assert.equal(state.accounts[0].passwordHistory.length,2);
  assert(state.audit.some(e=>e.action==='password.renewed'));
  assert(!JSON.stringify(state).includes(oldPassword));
});
test('failed password attempts persist a bounded lockout without issuing sessions',async t => {
  const f=await fixture(t);
  const password='testpass1234'; // Twelve-character boundary; synthetic only.
  await request(f.store,registration);
  const first=await f.store.verify(f.sent[0].token,password);await f.store.logout(first.sessionToken);
  for(let i=0;i<5;i++)await assert.rejects(createVowAccounts(f.options).login(registration.email,'SYNTHETIC-incorrect-password'),{status:401});
  await assert.rejects(createVowAccounts(f.options).login(registration.email,password),{status:401});
  const state=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));
  assert.equal(state.sessions.length,0);assert.equal(state.audit.filter(e=>e.action==='login.denied').length,5);
  f.advance(15*60000);assert(await f.store.login(registration.email,password));
});

test('terms review is required, single-use, expiring and bound to the current document bytes',async t => {
  const f=await fixture(t);
  await assert.rejects(f.store.requestVerification(registration),{status:400});
  await assert.rejects(f.store.requestVerification({...registration,termsReceipt:'a'.repeat(43)}),{status:400});
  const viewed=await f.store.recordTermsView('SYNTHETIC nonbinding account terms for isolated tests only.');
  const input={...registration,termsReceipt:viewed.receipt};
  await assert.rejects(f.store.requestVerification({...input,relationshipAcknowledged:false}),{status:400});
  await assert.rejects(createVowAccounts({...f.options,termsDigest:'b'.repeat(64)}).requestVerification(input),{status:400});
  assert.deepEqual(await f.store.requestVerification(input),{accepted:true});
  await assert.rejects(f.store.requestVerification(input),{status:400});
  assert.equal(f.sent.length,1);
  const {sessionToken}=await f.store.verify(f.sent[0].token,'SYNTHETIC-consent-password-2026');
  const saved=JSON.parse(await fs.readFile(path.join(f.directory,'accounts.json'),'utf8'));
  const consent=saved.accounts[0].consentHistory[0];
  assert.equal(consent.termsDigest,'b5f849ad13c5ae9650df0fb11933c43aa857b9502ee1464e57f371942a69087d');
  assert.equal(consent.relationshipAcknowledged,true);
  assert(consent.viewedAt<=consent.acceptedAt);
  assert(!JSON.stringify(saved).includes(viewed.receipt));
  assert.equal(await createVowAccounts({...f.options,termsDigest:'b'.repeat(64)}).resolveSession(sessionToken),null);
  const expired=await f.store.recordTermsView('SYNTHETIC nonbinding account terms for isolated tests only.');f.advance(30*60000);
  await assert.rejects(f.store.requestVerification({...registration,termsReceipt:expired.receipt}),{status:400});
});

test('exact terms bytes are archived outside releases and archive corruption cannot produce a review receipt',async t => {
  const f=await fixture(t);
  const text='SYNTHETIC nonbinding account terms for isolated tests only.';
  await assert.rejects(f.store.recordTermsView(text+'changed'),{status:503});
  await f.store.recordTermsView(text);
  const file=path.join(f.directory,'documents',f.options.termsDigest+'.txt');
  assert.equal(await fs.readFile(file,'utf8'),text);
  await fs.writeFile(file,'CORRUPTED SYNTHETIC DOCUMENT');
  await assert.rejects(f.store.recordTermsView(text),{status:503});
  assert.equal(await fs.readFile(file,'utf8'),'CORRUPTED SYNTHETIC DOCUMENT');
});
