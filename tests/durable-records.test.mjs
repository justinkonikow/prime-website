import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomBytes } from 'node:crypto';
import { createVowAccounts } from '../lib/vow-accounts.mjs';
import { consumerDirectory } from '../lib/consumer-portal.mjs';
import { auditDirectory } from '../lib/vow-audit.mjs';
import { appendAgentLog, readAgentLog, readAllowlist, saveAllowlistPerson } from '../lib/agent-comp.mjs';
import { readOrCreateSentinel, readSentinel, sentinelPredatesBoot } from '../lib/durable-sentinel.mjs';
import { VOW_PRIVACY_VERSION, VOW_TERMS_DIGEST, VOW_TERMS_TEXT, VOW_TERMS_VERSION } from '../lib/vow-terms.mjs';

const exec = promisify(execFile);
const PASSWORD = 'Local-preview-1';
const KEY = randomBytes(32).toString('base64');
const EMAIL = 'synthetic@example.invalid';

test('consumer, password, allowlist and agent log records reload after a restart', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-durable-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const env = { PRIME_DATA_DIR: root, VOW_PASSWORD_RECORD_KEY: KEY };
  const directory = consumerDirectory(env);
  assert.equal(directory, path.join(root, 'consumers'));
  assert.equal(auditDirectory(env), path.join(root, 'vow-audit'));
  let token = '';
  const store = createVowAccounts({
    directory,
    termsVersion: VOW_TERMS_VERSION,
    privacyVersion: VOW_PRIVACY_VERSION,
    termsDigest: VOW_TERMS_DIGEST,
    passwordRecordKey: KEY,
    requirePasswordRecord: true,
    now: () => Date.parse('2026-12-15T15:00:00Z'),
    sendVerification: async message => { token = message.token; },
  });
  const viewed = await store.recordTermsView(VOW_TERMS_TEXT);
  await store.requestVerification({
    name: 'Synthetic Consumer',
    email: EMAIL,
    password: PASSWORD,
    termsAccepted: true,
    privacyAccepted: true,
    bonaFideInterest: true, consumerAttestation: true,
    relationshipAcknowledged: true,
    portalServiceAcknowledged: true,
    termsReceipt: viewed.receipt,
  });
  await store.completeVerification(token);
  const actor = { purpose: 'agent-comp', licensed: true, admin: true, email: 'admin@primebrokerage.ca' };
  await saveAllowlistPerson({ actor, email: 'agent@primebrokerage.ca', licensed: true, env, now: new Date('2026-12-15T15:00:00Z') });
  await appendAgentLog({ env, who: 'agent@primebrokerage.ca', action: 'signin', query: { city: 'Synthetic' }, now: Date.parse('2026-12-15T15:00:00Z') });
  const accounts = await fs.readFile(path.join(directory, 'accounts.json'), 'utf8');
  const records = await fs.readFile(path.join(directory, 'password-records.json'), 'utf8');
  assert.equal(accounts.includes(PASSWORD), false);
  assert.equal(records.includes(PASSWORD), false);

  const child = await exec(process.execPath, ['--input-type=module', '-e', `
    import { createVowAccounts } from ${JSON.stringify(new URL('../lib/vow-accounts.mjs', import.meta.url).href)};
    import { readAllowlist, readAgentLog } from ${JSON.stringify(new URL('../lib/agent-comp.mjs', import.meta.url).href)};
    import { exportPasswordAudit } from ${JSON.stringify(new URL('../lib/vow-password-record.mjs', import.meta.url).href)};
    const env = process.env;
    const store = createVowAccounts({
      directory: process.env.CONSUMER_DIRECTORY,
      termsVersion: process.env.TERMS_VERSION,
      privacyVersion: process.env.PRIVACY_VERSION,
      termsDigest: process.env.TERMS_DIGEST,
      passwordRecordKey: process.env.VOW_PASSWORD_RECORD_KEY,
      requirePasswordRecord: true,
      now: () => Date.parse('2026-12-15T15:00:00Z'),
      sendVerification: async () => {},
    });
    const session = await store.login(process.env.FIXTURE_EMAIL, process.env.FIXTURE_PASSWORD);
    const audit = await exportPasswordAudit({
      directory: process.env.CONSUMER_DIRECTORY,
      key: process.env.VOW_PASSWORD_RECORD_KEY,
      actor: 'admin@primebrokerage.ca',
      now: Date.parse('2026-12-15T15:00:00Z'),
    });
    const people = await readAllowlist(env);
    const log = await readAgentLog(env);
    console.log(JSON.stringify({
      loggedIn: Boolean(session && session.sessionToken),
      recovered: audit.includes(process.env.FIXTURE_PASSWORD),
      licensed: people.some(person => person.email === 'agent@primebrokerage.ca' && person.licensed === true),
      signedIn: log.some(entry => entry.action === 'signin' && entry.who === 'agent@primebrokerage.ca'),
    }));
  `], {
    env: {
      ...process.env,
      PRIME_DATA_DIR: root,
      CONSUMER_DIRECTORY: directory,
      VOW_PASSWORD_RECORD_KEY: KEY,
      FIXTURE_EMAIL: EMAIL,
      FIXTURE_PASSWORD: PASSWORD,
      TERMS_VERSION: VOW_TERMS_VERSION,
      PRIVACY_VERSION: VOW_PRIVACY_VERSION,
      TERMS_DIGEST: VOW_TERMS_DIGEST,
    },
  });
  assert.deepEqual(JSON.parse(child.stdout), { loggedIn: true, recovered: true, licensed: true, signedIn: true });
  assert.equal(child.stdout.includes(PASSWORD), false);
  const again = await readAllowlist(env);
  assert.equal(again[0].email, 'agent@primebrokerage.ca');
  assert.equal((await readAgentLog(env))[0].action, 'signin');
});

test('a sentinel counts only when it was written before this process started', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-sentinel-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const boot = Date.parse('2026-12-15T16:00:00Z');
  const first = await readOrCreateSentinel(root, boot - 60 * 60 * 1000);
  assert.equal(sentinelPredatesBoot(first, boot), true);
  assert.equal((await readSentinel(root)).marker, first.marker);
  const sameBoot = await readOrCreateSentinel(root, boot);
  assert.equal(sameBoot.writtenAt, first.writtenAt);
  assert.equal(sentinelPredatesBoot({ marker: first.marker, writtenAt: new Date(boot).toISOString() }, boot), false);
  const route = await fs.readFile('app/api/durable-sentinel/route.ts', 'utf8');
  const check = await fs.readFile('scripts/durable-check.mjs', 'utf8');
  assert.match(route, /text\/plain/);
  assert.match(check, /console\.log\(verdict\)/);
  assert.equal(check.includes('ClosePrice'), false);
});
