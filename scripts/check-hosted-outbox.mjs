// Run only against a dedicated /qa/ fixture directory. Uses deployed delivery
// code with injected mock CRM/email. No actual external requests are permitted.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const [mode, suppliedRoot, suppliedLibrary] = process.argv.slice(2);
assert(['seed', 'recover', 'restore'].includes(mode));
assert(suppliedRoot && path.isAbsolute(suppliedRoot));
const root = path.resolve(suppliedRoot);
assert(root.includes('/qa/') && root.endsWith('/r31-outbox-persistence'));
const { acceptLead, retryPending, queueSummary } = await import(pathToFileURL(path.resolve(suppliedLibrary || 'lib/leads.mjs')));
const directory = path.join(root, mode === 'restore' ? 'restored-outbox' : 'outbox');
const backupFile = path.join(root, 'synthetic-outbox.json.gz');
const env = { FUB_API_KEY: 'SYNTHETIC-NONFUNCTIONAL-KEY', SMTP_HOST: 'smtp.example.invalid', SMTP_USER: 'synthetic@example.invalid',
  SMTP_PASS: 'SYNTHETIC-NONFUNCTIONAL-VALUE', MAIL_FROM: 'synthetic@example.invalid', PRIME_TEST_MODE: '0' };
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const response = data => ({ ok: true, status: 200, json: async () => data });
const counters = { events: 0, emails: 0, tasks: 0 };
const fetcher = async (url, options = {}) => {
  const u = new URL(url), method = options.method || 'GET';
  assert.equal(u.origin, 'https://api.followupboss.com');
  if (u.pathname === '/v1/people' && method === 'GET') return response({ people: [] });
  if (u.pathname === '/v1/users' && method === 'GET') return response({ users: [{ id: 11, name: 'Alex Bejenaru', status: 'Active', pauseLeadDistribution: false }] });
  if (u.pathname === '/v1/events' && method === 'POST') {
    const event = JSON.parse(options.body);
    assert(event.person.emails.every(item => item.value.endsWith('@example.invalid')));
    assert(event.person.tags.includes('PRIME-Web'));
    counters.events++;
    return response({ id: 900001, assignedUserId: 11, assignedTo: 'Alex Bejenaru' });
  }
  if (u.pathname === '/v1/tasks' && method === 'GET') return response({ tasks: [] });
  if (u.pathname === '/v1/tasks' && method === 'POST') { counters.tasks++; return response({ id: 900002 }); }
  throw Error('Unexpected mocked CRM route');
};
const sendMail = async message => {
  assert.equal(message.to, 'info@primebrokerage.ca');
  assert(message.text.includes('synthetic-outbox@example.invalid'));
  counters.emails++;
  return { accepted: ['info@primebrokerage.ca'], messageId: '<synthetic-outbox@example.invalid>' };
};

if (mode === 'seed') {
  await fs.mkdir(root, { mode: 0o700 });
  // CRM succeeds before the interruption; inbox delivery fails. Persisted CRM
  // acceptance must prevent a second event after a real process replacement.
  let attemptedMail = 0;
  const result = await acceptLead({ name: 'Synthetic Outbox Hosting Test', email: 'synthetic-outbox@example.invalid', consent: true,
    message: 'Synthetic delivery-resumption fixture only', sourcePage: '/qa/synthetic-outbox', intent: 'buy' },
  { env, directory, fetcher, sendMail: async () => { attemptedMail++; throw Error('Synthetic interrupted inbox transport'); } });
  assert.equal(result.status, 202);
  assert.deepEqual(counters, { events: 1, emails: 0, tasks: 1 });
  assert.equal(attemptedMail, 1);
  assert.deepEqual(await queueSummary(directory), { pending: 1, needsReview: 0, corrupt: 0 });
  const names = await fs.readdir(directory);
  assert.equal(names.length, 1);
  assert(/^[a-f0-9]{64}\.json$/.test(names[0]));
  const bytes = await fs.readFile(path.join(directory, names[0]));
  const entry = JSON.parse(bytes);
  assert(entry.channels.crm.done && entry.channels.followup.done && !entry.channels.email.done);
  await fs.writeFile(backupFile, gzipSync(JSON.stringify({ synthetic: true, name: names[0], sha256: sha(bytes), content: bytes.toString('base64') })), { flag: 'wx', mode: 0o600 });
  console.log(JSON.stringify({ phase: 'seed', partialAcceptancePersisted: true, pendingInbox: 1, mockEvents: counters.events, mockTasks: counters.tasks,
    actualCRMRequests: 0, actualEmails: 0, feedRequests: 0 }));
} else {
  if (mode === 'restore') {
    const backup = JSON.parse(gunzipSync(await fs.readFile(backupFile)));
    assert(backup.synthetic && /^[a-f0-9]{64}\.json$/.test(backup.name));
    const bytes = Buffer.from(backup.content, 'base64');
    assert.equal(sha(bytes), backup.sha256);
    await fs.mkdir(directory, { mode: 0o700 });
    await fs.writeFile(path.join(directory, backup.name), bytes, { flag: 'wx', mode: 0o600 });
  }
  assert.deepEqual(await queueSummary(directory), { pending: 1, needsReview: 0, corrupt: 0 });
  const [name] = await fs.readdir(directory);
  const before = JSON.parse(await fs.readFile(path.join(directory, name), 'utf8'));
  const now = Math.max(Date.now(), before.createdAt + 60000);
  await retryPending({ env, directory, fetcher, sendMail, now });
  assert.deepEqual(await queueSummary(directory), { pending: 0, needsReview: 0, corrupt: 0 });
  assert.deepEqual(counters, { events: 0, emails: 1, tasks: 0 });
  await retryPending({ env, directory, fetcher, sendMail, now });
  assert.deepEqual(counters, { events: 0, emails: 1, tasks: 0 });
  const after = JSON.parse(await fs.readFile(path.join(directory, name), 'utf8'));
  assert(after.delivered && Object.values(after.channels).every(channel => channel.done));
  assert.equal(after.id, before.id);
  console.log(JSON.stringify({ phase: mode, retainedReceipt: true, resumedInboxOnly: true, noDuplicateCRMOrTask: true, repeatedRecoveryNoDuplicate: true,
    pending: 0, actualCRMRequests: 0, actualEmails: 0, feedRequests: 0 }));
}
