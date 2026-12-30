// Isolated acceptance probe for the DEPLOYED account engine. No live email,
// CRM, listing requests or production account files. Never print fixture tokens.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

const [mode, suppliedRoot, suppliedEngine] = process.argv.slice(2);
assert(['seed', 'check', 'restore'].includes(mode), 'Use seed, check or restore');
assert(suppliedRoot && path.isAbsolute(suppliedRoot), 'Explicit absolute QA root required');
const root = path.resolve(suppliedRoot);
assert(root.includes('/qa/') && root.endsWith('/r30-account-persistence'), 'Dedicated QA root required');
const engine = path.resolve(suppliedEngine || 'lib/vow-accounts.mjs');
const { createVowAccounts } = await import(pathToFileURL(engine));
const text = 'SYNTHETIC NONBINDING NOTICE. Hosting acceptance fixture only; no actual agreement or consumer access.';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const termsDigest = digest(text);
const directory = path.join(root, 'accounts');
const harnessFile = path.join(root, 'synthetic-harness.json');
const backupFile = path.join(root, 'synthetic-account-backup.json.gz');
const options = { termsVersion: 'synthetic-host-1', privacyVersion: 'synthetic-host-1', termsDigest, consumerAccessApproved: false };
let mail;
const storeAt = directory => createVowAccounts({ ...options, directory, sendVerification: async message => { mail = message; } });

async function inventory(base, relative = '') {
  const rows = [];
  for (const entry of await fs.readdir(path.join(base, relative), { withFileTypes: true })) {
    const name = path.posix.join(relative, entry.name);
    assert(!entry.isSymbolicLink(), 'No symlinks in acceptance backup');
    if (entry.isDirectory()) rows.push(...await inventory(base, name));
    else {
      assert(entry.isFile(), 'Unexpected file type');
      assert(name === 'accounts.json' || /^documents\/[a-f0-9]{64}\.txt$/.test(name), 'Unexpected account file');
      const bytes = await fs.readFile(path.join(base, name));
      rows.push({ path: name, sha256: digest(bytes), content: bytes.toString('base64') });
    }
  }
  return rows.sort((a, b) => a.path.localeCompare(b.path));
}
async function verifyAccount(base, token) {
  const account = await storeAt(base).resolveSession(token);
  assert(account?.verified && account.role === 'client');
  assert.deepEqual(account.permissions, []);
  const raw = await fs.readFile(path.join(base, 'accounts.json'), 'utf8');
  const state = JSON.parse(raw);
  assert.equal(state.accounts.length, 1);
  assert(!raw.includes(token));
  assert.equal(state.accounts[0].consentHistory.length, 1);
  assert.equal(state.accounts[0].consentHistory[0].termsDigest, termsDigest);
  assert(state.audit.some(row => row.action === 'account.verified'));
  assert(state.audit.some(row => row.action === 'session.started'));
  assert.equal(digest(await fs.readFile(path.join(base, 'documents', termsDigest + '.txt'))), termsDigest);
  return { verifiedAccount: true, sessionRecovered: true, roleRestricted: true, consentRecovered: true, auditRecovered: true, exactTermsRecovered: true };
}

if (mode === 'seed') {
  await fs.mkdir(root, { recursive: false, mode: 0o700 });
  const store = storeAt(directory);
  const { receipt } = await store.recordTermsView(text);
  await store.requestVerification({ name: 'Synthetic Hosting Acceptance', email: 'synthetic-hosting@example.invalid', password: 'Synthetic-hosting-1', termsReceipt: receipt,
    termsAccepted: true, privacyAccepted: true, relationshipAcknowledged: true, bonaFideInterest: true, consumerAttestation: true, role: 'agent' });
  const password = randomBytes(32).toString('base64url');
  const { sessionToken } = await store.verify(mail.token, password);
  const raw = await fs.readFile(path.join(directory, 'accounts.json'), 'utf8');
  assert(!raw.includes(password) && !raw.includes(mail.token));
  await fs.writeFile(harnessFile, JSON.stringify({ synthetic: true, sessionToken }) + '\n', { flag: 'wx', mode: 0o600 });
  const checks = await verifyAccount(directory, sessionToken);
  const files = await inventory(directory);
  await fs.writeFile(backupFile, gzipSync(JSON.stringify({ synthetic: true, version: 1, files })), { flag: 'wx', mode: 0o600 });
  console.log(JSON.stringify({ phase: 'seed', ...checks, backupFiles: files.length, actualEmails: 0, feedRequests: 0, CRMRequests: 0 }));
} else {
  const harness = JSON.parse(await fs.readFile(harnessFile, 'utf8'));
  assert.equal(harness.synthetic, true);
  if (mode === 'check') {
    console.log(JSON.stringify({ phase: 'after-restart', ...await verifyAccount(directory, harness.sessionToken), actualEmails: 0, feedRequests: 0, CRMRequests: 0 }));
  } else {
    const backup = JSON.parse(gunzipSync(await fs.readFile(backupFile)));
    assert(backup.synthetic === true && backup.version === 1 && backup.files.length === 2);
    const target = path.join(root, 'restored-accounts');
    await fs.mkdir(target, { recursive: false, mode: 0o700 });
    for (const file of backup.files) {
      assert(file.path === 'accounts.json' || /^documents\/[a-f0-9]{64}\.txt$/.test(file.path));
      const bytes = Buffer.from(file.content, 'base64');
      assert.equal(digest(bytes), file.sha256);
      const destination = path.join(target, file.path);
      await fs.mkdir(path.dirname(destination), { recursive: true, mode: 0o700 });
      await fs.writeFile(destination, bytes, { flag: 'wx', mode: 0o600 });
    }
    console.log(JSON.stringify({ phase: 'restore', archiveHashesVerified: true, ...await verifyAccount(target, harness.sessionToken), actualEmails: 0, feedRequests: 0, CRMRequests: 0 }));
  }
}
