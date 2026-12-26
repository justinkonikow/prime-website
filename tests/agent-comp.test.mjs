import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { signMemberSession } from '../lib/member-session.mjs';
import {
  appendAgentLog, claimAgentSession, findAgent, readAgentCompSession, readAgentLog,
  redeemAgentLink, removeAllowlistPerson, requestAgentLink, saveAllowlistPerson,
  searchAgentComps,
} from '../lib/agent-comp.mjs';

const SECRET = 'agent-comp-test-secret';
const HIDDEN = '99 Withheld Lane';

function envFor(dir, extra = {}) {
  return { AGENT_COMP_DIR: dir, MEMBER_SESSION_SECRET: SECRET, SOLD_SEARCH_SOURCE: 'fixture', ...extra };
}

function row(partial) {
  return {
    MlsStatus: 'Sold',
    StandardStatus: 'Sold',
    TransactionType: 'For Sale',
    InternetEntireListingDisplayYN: true,
    InternetAddressDisplayYN: true,
    ListingContractDate: '2026-10-01',
    PropertyType: 'Residential',
    ListOfficeName: 'Synthetic North Brokerage',
    City: 'London',
    CloseDate: '2026-11-01',
    ClosePrice: 500000,
    ListPrice: 510000,
    BedroomsTotal: 3,
    BathroomsTotalInteger: 2,
    UnparsedAddress: '10 Synthetic Street',
    ListingKey: 'SYN-AGENT-1',
    ...partial,
  };
}

function feed(rows, now) {
  return async function fetchPage({ skip, top }) {
    return { value: rows.slice(skip, skip + top), count: rows.length, fetchedAt: now };
  };
}

test('licensed agents sign in by work email and allowlist, and other sessions do not', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-agent-'));
  const env = envFor(dir, { AGENT_COMP_ADMINS: 'admin@primebrokerage.ca' });
  const now = Date.parse('2026-12-15T12:00:00Z');
  assert.equal(await findAgent('visitor@gmail.com', env), null);
  assert.equal(await findAgent('stranger@primebrokerage.ca', env), null);
  await assert.rejects(
    () => requestAgentLink({ email: 'stranger@primebrokerage.ca', env, origin: 'https://prototype.primebrokerage.ca', now, mailer: async () => { throw new Error('should not send'); } }),
    /not on the licensed agent list/,
  );
  const admin = { purpose: 'agent-comp', licensed: true, admin: true, email: 'admin@primebrokerage.ca', lastActivityAt: now, expiresAt: now + 1000, board: 'trreb_vow' };
  await saveAllowlistPerson({ actor: admin, email: 'staff@primebrokerage.ca', licensed: false, env, now: new Date(now) });
  await saveAllowlistPerson({ actor: admin, email: 'agent@primebrokerage.ca', licensed: true, env, now: new Date(now) });
  await assert.rejects(
    () => requestAgentLink({ email: 'staff@primebrokerage.ca', env, origin: 'https://prototype.primebrokerage.ca', now, mailer: async () => {} }),
    /not on the licensed agent list/,
  );
  let sent = null;
  await requestAgentLink({
    email: 'agent@primebrokerage.ca',
    env,
    origin: 'https://prototype.primebrokerage.ca',
    now,
    mailer: message => { sent = message; },
  });
  assert.equal(sent.to, 'agent@primebrokerage.ca');
  assert.match(sent.url, /^https:\/\/prototype\.primebrokerage\.ca\/api\/agent-comp\/verify\?token=/);
  const token = new URL(sent.url).searchParams.get('token');
  const first = await redeemAgentLink({ token, env, now: now + 1000 });
  assert.equal(first.payload.email, 'agent@primebrokerage.ca');
  assert.equal(first.payload.licensed, true);
  assert.equal(first.payload.board, 'trreb_vow');
  assert.equal(first.payload.purpose, 'agent-comp');
  assert.equal(first.payload.admin, false);
  await assert.rejects(() => redeemAgentLink({ token, env, now: now + 2000 }), /not valid/);
  const session = await readAgentCompSession(first.token, env, now + 2000);
  assert.equal(session.email, 'agent@primebrokerage.ca');
  assert.equal(session.acknowledged, false);
  const consumer = signMemberSession({ purpose: 'consumer', email: 'agent@primebrokerage.ca', licensed: true, board: 'trreb_vow', lastActivityAt: now, expiresAt: now + 10000 }, SECRET);
  assert.equal(await readAgentCompSession(consumer, env, now), null);
  const member = signMemberSession({ role: 'agent', purpose: 'residential-consumer-service', email: 'agent@primebrokerage.ca', cities: ['London'], lastActivityAt: now, expiresAt: now + 10000 }, SECRET);
  assert.equal(await readAgentCompSession(member, env, now), null);
  const second = await claimAgentSession({ email: 'agent@primebrokerage.ca', licensed: true, admin: false }, env, now + 3000);
  assert.equal(second.concurrent, true);
  assert.equal(await readAgentCompSession(first.token, env, now + 3000), null);
  assert.equal((await readAgentCompSession(second.token, env, now + 3000)).email, 'agent@primebrokerage.ca');
  const mode = (await fs.stat(path.join(dir, 'allowlist.json'))).mode & 0o777;
  assert.equal(mode, 0o600);
  await removeAllowlistPerson({ actor: admin, email: 'agent@primebrokerage.ca', env });
  assert.equal((await findAgent('agent@primebrokerage.ca', env)), null);
});

test('agent comps stay residential, fresh, and free of hidden streets', async () => {
  const now = Date.parse('2026-12-15T12:00:00Z');
  const session = {
    purpose: 'agent-comp',
    board: 'trreb_vow',
    licensed: true,
    admin: false,
    email: 'agent@primebrokerage.ca',
    lastActivityAt: now,
    expiresAt: now + 60 * 60 * 1000,
    acknowledged: true,
  };
  const rows = [
    row({ ListingKey: 'SYN-HOME' }),
    row({ ListingKey: 'SYN-FARM', PropertyType: 'Farm', UnparsedAddress: '1 Farm Road' }),
    row({ ListingKey: 'SYN-COMM', PropertyType: 'Commercial', UnparsedAddress: '2 Shop Street' }),
    row({ ListingKey: 'SYN-EXPIRED', StandardStatus: 'Expired', UnparsedAddress: '3 Expired Road' }),
    row({ ListingKey: 'SYN-HIDDEN', InternetAddressDisplayYN: false, UnparsedAddress: HIDDEN }),
    row({ ListingKey: 'SYN-OFFICE', ListOfficeName: '' }),
  ];
  const result = await searchAgentComps(
    { city: 'London', preset: '365' },
    { session, now, today: '2026-12-06', fetchPage: feed(rows, now) },
  );
  const ids = result.listings.map(item => item.id);
  assert.deepEqual(ids.sort(), ['SYN-HIDDEN', 'SYN-HOME']);
  const hidden = result.listings.find(item => item.id === 'SYN-HIDDEN');
  assert.equal(hidden.address, null);
  assert.equal(hidden.listOfficeName, 'Synthetic North Brokerage');
  const encoded = JSON.stringify(result);
  assert.equal(encoded.includes(HIDDEN), false);
  assert.equal(encoded.includes('1 Farm Road'), false);
  assert.equal(encoded.includes('2 Shop Street'), false);
  assert.equal(encoded.includes('3 Expired Road'), false);
  assert.equal(result.board, 'trreb_vow');
  assert.match(result.disclaimer, /TRREB VOW/);
  await assert.rejects(
    () => searchAgentComps({ city: 'London', preset: '365', propertyType: 'Commercial' }, { session, now, today: '2026-12-06', fetchPage: feed(rows, now) }),
    /residential only/,
  );
  await assert.rejects(
    () => searchAgentComps({ city: 'London', preset: '90' }, { session, now, today: '2026-12-06', fetchPage: feed(rows, now - 25 * 60 * 60 * 1000) }),
    /older than 24 hours/,
  );
  const quiet = { ...session, acknowledged: false };
  await assert.rejects(
    () => searchAgentComps({ city: 'London', preset: '365' }, { session: quiet, now, today: '2026-12-06', fetchPage: feed(rows, now) }),
    /acknowledgement/,
  );
});

test('agent search logs keep the query for 12 months and skip raw records', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-agent-log-'));
  const env = envFor(dir);
  const now = Date.parse('2026-12-15T12:00:00Z');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'access.jsonl'), JSON.stringify({
    at: new Date(now - 366 * 24 * 60 * 60 * 1000).toISOString(),
    who: 'old@primebrokerage.ca',
    action: 'search',
    query: { city: 'Old' },
    viewId: '',
  }) + '\n', { mode: 0o600 });
  await appendAgentLog({
    env,
    who: 'agent@primebrokerage.ca',
    action: 'search',
    query: { city: 'London', propertyType: 'Residential', minBeds: '3' },
    now,
  });
  await appendAgentLog({
    env,
    who: 'agent@primebrokerage.ca',
    action: 'view',
    query: { city: 'London' },
    viewId: 'SYN-HOME',
    now: now + 1000,
  });
  const log = await readAgentLog(env);
  assert.equal(log.some(item => item.who === 'old@primebrokerage.ca'), false);
  assert.equal(log.length, 2);
  assert.equal(log[0].who, 'agent@primebrokerage.ca');
  assert.equal(log[0].query.city, 'London');
  assert.equal(log[1].action, 'view');
  assert.equal(log[1].viewId, 'SYN-HOME');
  const text = JSON.stringify(log);
  assert.equal(text.includes(HIDDEN), false);
  assert.equal(text.includes('UnparsedAddress'), false);
  const mode = (await fs.stat(path.join(dir, 'access.jsonl'))).mode & 0o777;
  assert.equal(mode, 0o600);
});

test('the sold page keeps the member form and the export stays closed', async () => {
  const sold = await fs.readFile('app/sold/page.tsx', 'utf8');
  assert.match(sold, /!session \? <MemberSoldSignIn/);
  assert.match(sold, /AgentCompPanel/);
  const exported = await fs.readFile('app/api/sold/export/route.ts', 'utf8');
  assert.match(exported, /403/);
  const panel = await fs.readFile('components/AgentCompPanel.tsx', 'utf8');
  assert.equal(panel.includes('Save selected comps'), false);
  assert.equal(panel.includes('/api/agent-comp/pdf'), false);
  assert.match(panel, /NoBulkCopy/);
  assert.equal(await fs.access('app/api/agent-comp/pdf/route.ts').then(() => true, () => false), false);
  assert.equal(await fs.access('app/sold/comps/page.tsx').then(() => true, () => false), false);
  const gate = await fs.readFile('lib/sold-gate.mjs', 'utf8');
  assert.match(gate, /action: '\/api\/member\/login'/);
});
