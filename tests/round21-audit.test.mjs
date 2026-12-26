import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { createVowAccounts } from '../lib/vow-accounts.mjs';
import { exportPasswordAudit, readPasswordAccessLog } from '../lib/vow-password-record.mjs';
import { VOW_TERMS_DIGEST, VOW_TERMS_TEXT, VOW_TERMS_VERSION, VOW_PRIVACY_VERSION } from '../lib/vow-terms.mjs';

const PASSWORD = 'Local-preview-1';
const KEY = randomBytes(32).toString('base64');

async function storeFor(t, extra = {}) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'vow-record-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  let token = '';
  let now = Date.parse('2026-12-15T15:00:00Z');
  const store = createVowAccounts({
    directory,
    termsVersion: VOW_TERMS_VERSION,
    privacyVersion: VOW_PRIVACY_VERSION,
    termsDigest: VOW_TERMS_DIGEST,
    consumerAccessApproved: true,
    passwordRecordKey: KEY,
    requirePasswordRecord: true,
    now: () => now,
    sendVerification: async message => { token = message.token; },
    ...extra,
  });
  return { directory, store, now: () => now, advance: days => { now += days * 86400000; }, token: () => token };
}

test('a consumer password is required and the recoverable copy stays encrypted', async t => {
  const f = await storeFor(t);
  const viewed = await f.store.recordTermsView(VOW_TERMS_TEXT);
  await assert.rejects(() => f.store.requestVerification({
    name: 'Synthetic Consumer',
    email: 'synthetic@example.invalid',
    termsAccepted: true,
    privacyAccepted: true,
    bonaFideInterest: true, consumerAttestation: true,
    relationshipAcknowledged: true,
    portalServiceAcknowledged: true,
    termsReceipt: viewed.receipt,
  }), error => error.status === 400);
  const again = await f.store.recordTermsView(VOW_TERMS_TEXT);
  await f.store.requestVerification({
    name: 'Synthetic Consumer',
    email: 'synthetic@example.invalid',
    password: PASSWORD,
    termsAccepted: true,
    privacyAccepted: true,
    bonaFideInterest: true, consumerAttestation: true,
    relationshipAcknowledged: true,
    portalServiceAcknowledged: true,
    termsReceipt: again.receipt,
  });
  await f.store.completeVerification(f.token());
  const accounts = await fs.readFile(path.join(f.directory, 'accounts.json'), 'utf8');
  const records = await fs.readFile(path.join(f.directory, 'password-records.json'), 'utf8');
  assert.equal(accounts.includes(PASSWORD), false);
  assert.equal(records.includes(PASSWORD), false);
  assert.match(records, /"ciphertext"/);
  const audit = await exportPasswordAudit({ directory: f.directory, key: KEY, actor: 'admin@primebrokerage.ca', now: f.now() });
  assert.match(audit, new RegExp('Password: ' + PASSWORD));
  const log = await readPasswordAccessLog(f.directory);
  assert.equal(log[0].action, 'export');
  assert.equal(log[0].actor, 'admin@primebrokerage.ca');
  assert.equal(JSON.stringify(log).includes(PASSWORD), false);
  f.advance(90 + 179);
  const kept = await exportPasswordAudit({ directory: f.directory, key: KEY, actor: 'admin@primebrokerage.ca', now: f.now() });
  assert.match(kept, new RegExp('Password: ' + PASSWORD));
  f.advance(3);
  const dropped = await exportPasswordAudit({ directory: f.directory, key: KEY, actor: 'admin@primebrokerage.ca', now: f.now() });
  assert.equal(dropped.includes(PASSWORD), false);
  const route = await fs.readFile('app/api/account/password-audit/route.ts', 'utf8');
  assert.match(route, /session.admin !== true/);
  const desk = await fs.readFile('components/AccountDesk.tsx', 'utf8');
  assert.equal(desk.includes('password-audit'), false);
});

test('registration fails closed when the password record key is missing', async t => {
  const f = await storeFor(t, { passwordRecordKey: '', requirePasswordRecord: true });
  const viewed = await f.store.recordTermsView(VOW_TERMS_TEXT);
  await assert.rejects(() => f.store.requestVerification({
    name: 'Synthetic Consumer',
    email: 'synthetic@example.invalid',
    password: PASSWORD,
    termsAccepted: true,
    privacyAccepted: true,
    bonaFideInterest: true, consumerAttestation: true,
    relationshipAcknowledged: true,
    portalServiceAcknowledged: true,
    termsReceipt: viewed.receipt,
  }), error => error.status === 503);
});
