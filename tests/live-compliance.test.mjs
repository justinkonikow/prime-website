import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { authenticateMember, loginMember, readMemberSession } from '../lib/member-session.mjs';
import { openRosterMemberAccounts, provisionRosterMember } from '../lib/roster-members.mjs';
import { getRequestOrigin, publicUrl, requestIsSecure } from '../lib/request-origin.mjs';
import { clientAddress } from '../lib/client-address.mjs';
import { getActiveResidentialListing, searchActiveResidential } from '../lib/active-listings.mjs';
import { appendVowAudit, readVowAudit } from '../lib/vow-audit.mjs';

const NOW = Date.parse('2026-12-13T15:00:00Z');
const DEMO = 'Local-preview-1';
const AGENT_PASSWORD = 'Agent-access-19';
const REVIEWER_PASSWORD = 'Review-access-19';

function request({ url = 'https://0.0.0.0:10000/sold', headers = {} } = {}) {
  const bag = new Map(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]));
  return { url, headers: { get: name => bag.get(name.toLowerCase()) || null } };
}

function listing(overrides = {}) {
  return {
    ListingKey: 'SYNTHETIC1',
    StandardStatus: 'Active',
    MlsStatus: 'Active',
    TransactionType: 'For Sale',
    PropertyType: 'Residential',
    InternetEntireListingDisplayYN: true,
    InternetAddressDisplayYN: true,
    ListOfficeName: 'Example Brokerage',
    ListAgentFullName: 'Synthetic Agent',
    ListPrice: 500000,
    UnparsedAddress: '1 Synthetic Street',
    City: 'London',
    BedroomsTotal: 3,
    BathroomsTotalInteger: 2,
    ModificationTimestamp: new Date(NOW).toISOString(),
    ...overrides,
  };
}

function feed(rows, { date = new Date(NOW).toUTCString(), status = 200 } = {}) {
  const impl = async (url, init) => {
    impl.last = { url, init };
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: { get: name => name.toLowerCase() === 'date' ? date : null },
      json: async () => ({ value: rows, '@odata.count': rows.length }),
    };
  };
  return impl;
}

test('public origin ignores Render internal 0.0.0.0 and prefers the configured site', () => {
  const internal = request({ headers: { 'x-forwarded-proto': 'https', 'x-forwarded-host': '0.0.0.0:10000', host: '0.0.0.0:10000' } });
  assert.equal(getRequestOrigin(internal, { SITE_ORIGIN: 'https://prototype.primebrokerage.ca' }), 'https://prototype.primebrokerage.ca');
  assert.equal(requestIsSecure(internal, { SITE_ORIGIN: 'https://prototype.primebrokerage.ca' }), true);
  const forwarded = request({ headers: { 'x-forwarded-proto': 'https', 'x-forwarded-host': 'prototype.primebrokerage.ca' } });
  assert.equal(getRequestOrigin(forwarded, {}), 'https://prototype.primebrokerage.ca');
  const host = request({ headers: { host: 'prototype.primebrokerage.ca' } });
  assert.equal(getRequestOrigin(host, {}), 'http://prototype.primebrokerage.ca');
  const local = request({ url: 'http://127.0.0.1:3000/sold' });
  assert.equal(getRequestOrigin(local, {}), 'http://127.0.0.1:3000');
  const broken = request({ url: 'https://0.0.0.0:10000/sold' });
  assert.equal(publicUrl(broken, '/sold/').hostname === '0.0.0.0', false);
  assert.equal(publicUrl(forwarded, '/sold/').href, 'https://prototype.primebrokerage.ca/sold/');
});

test('rate-limit address uses the trusted proxy hop, not the first forwarded value', () => {
  const spoofed = request({ headers: { 'x-forwarded-for': '1.2.3.4, 203.0.113.10' } });
  assert.equal(clientAddress(spoofed, { TRUSTED_PROXY_HOPS: '1' }), '203.0.113.10');
  assert.equal(clientAddress(spoofed, { TRUSTED_PROXY_HOPS: '2' }), '1.2.3.4');
  assert.equal(clientAddress(request({ headers: { 'x-forwarded-for': 'not-an-ip, 198.51.100.8' } }), {}), '198.51.100.8');
  assert.equal(clientAddress(request(), {}), 'local');
});

test('live mode accepts a reviewer and an individual member account, and refuses the shared password', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-member-live-'));
  const env = {
    MEMBER_SESSION_SECRET: 'synthetic-session-secret-1',
    TREB_VOW_TOKEN: 'synthetic-token',
    SOLD_SEARCH_SOURCE: 'live',
    MEMBER_DIRECTORY: directory,
    MEMBER_DEMO_PASSWORD: DEMO,
    PROPTX_REVIEWER_EMAIL: 'compliance@example.com',
    PROPTX_REVIEWER_PASSWORD: REVIEWER_PASSWORD,
  };
  await assert.rejects(
    () => authenticateMember({ email: 'alex@primebrokerage.ca', password: DEMO, env, accounts: openRosterMemberAccounts(env) }),
    error => error.status === 401,
  );
  assert.throws(
    () => loginMember({ email: 'alex@primebrokerage.ca', password: DEMO, env, now: NOW }),
    error => error.status === 503,
  );
  const reviewer = await authenticateMember({ email: 'compliance@example.com', password: REVIEWER_PASSWORD, env, now: NOW });
  assert.equal(reviewer.payload.role, 'reviewer');
  assert.equal(reviewer.payload.purpose, 'compliance-review');
  assert.equal(readMemberSession(reviewer.token, env, NOW + 59 * 60 * 1000).email, 'compliance@example.com');
  assert.equal(readMemberSession(reviewer.token, env, NOW + 60 * 60 * 1000), null);
  await assert.rejects(
    () => authenticateMember({ email: 'compliance@example.com', password: 'Review-access-00', env, now: NOW }),
    error => error.status === 401,
  );
  const provisioned = await provisionRosterMember({ email: 'alex@primebrokerage.ca', password: AGENT_PASSWORD, env, now: () => NOW });
  assert.equal(provisioned.provisioned, true);
  assert.equal(JSON.stringify(provisioned).includes(AGENT_PASSWORD), false);
  const member = await authenticateMember({
    email: 'alex@primebrokerage.ca',
    password: AGENT_PASSWORD,
    env,
    now: NOW,
    accounts: openRosterMemberAccounts(env, () => NOW),
  });
  assert.equal(member.payload.role, 'agent');
  assert.equal(member.payload.email, 'alex@primebrokerage.ca');
  assert.equal(member.payload.purpose, 'residential-consumer-service');
  const accounts = openRosterMemberAccounts(env, () => NOW);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await assert.rejects(() => accounts.login('alex@primebrokerage.ca', 'Wrong-access-19'), error => error.status === 401);
  }
  await assert.rejects(() => accounts.login('alex@primebrokerage.ca', AGENT_PASSWORD), error => error.status === 401);
  await fs.rm(directory, { recursive: true, force: true });
});

test('reviewer provisioning records the account without printing the password', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-reviewer-'));
  const child = spawn(process.execPath, ['scripts/provision-vow-reviewer.mjs'], {
    env: {
      ...process.env,
      VOW_AUDIT_DIRECTORY: directory,
      PROPTX_REVIEWER_EMAIL: 'compliance@example.com',
      PROPTX_REVIEWER_PASSWORD: REVIEWER_PASSWORD,
    },
  });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });
  const code = await new Promise(resolve => child.once('exit', resolve));
  assert.equal(code, 0);
  assert.match(output, /compliance@example.com/);
  assert.equal(output.includes(REVIEWER_PASSWORD), false);
  const events = await readVowAudit(directory);
  assert.equal(events[0].action, 'vow.reviewer.provisioned');
  assert.equal(JSON.stringify(events).includes(REVIEWER_PASSWORD), false);
  await fs.rm(directory, { recursive: true, force: true });
});

test('active residential listings stay on the AMPRE host and fail closed', async () => {
  let calls = 0;
  const unconfigured = await searchActiveResidential({}, {
    env: {},
    fetchImpl: async () => { calls += 1; throw new Error('called'); },
    now: NOW,
  });
  assert.equal(calls, 0);
  assert.equal(unconfigured.available, false);
  assert.equal(unconfigured.live, false);
  assert.equal(unconfigured.count, 0);
  assert.equal(unconfigured.reason, 'missing_idx_token');
  assert.equal(unconfigured.listings.length, 0);
  const vowOnly = await searchActiveResidential({}, {
    env: { TREB_VOW_TOKEN: 'vow-token-must-not-be-used', TREB_VOW_BASE_URL: 'https://evil.example/odata' },
    fetchImpl: async () => { calls += 1; throw new Error('called'); },
    now: NOW,
  });
  assert.equal(calls, 0);
  assert.equal(vowOnly.reason, 'missing_idx_token');
  assert.equal(vowOnly.live, false);
  const skipped = await searchActiveResidential({ asset: 'commercial' }, {
    env: { AMPRE_IDX_TOKEN: 'idx-token', TREB_VOW_TOKEN: 'vow-token-must-not-be-used' },
    fetchImpl: async () => { calls += 1; throw new Error('called'); },
    now: NOW,
  });
  assert.equal(calls, 0);
  assert.equal(skipped.live, false);
  const impl = feed([
    listing(),
    listing({ ListingKey: 'COMMERCIAL1', PropertyType: 'Commercial', ListOfficeName: 'Other Brokerage' }),
    listing({ ListingKey: 'NOOFFICE', ListOfficeName: '' }),
    listing({ ListingKey: 'LEASE1', TransactionType: 'For Lease' }),
  ]);
  const result = await searchActiveResidential({ city: 'London' }, {
    env: { AMPRE_IDX_TOKEN: 'idx-token', TREB_VOW_TOKEN: 'vow-token-must-not-be-used', TREB_VOW_BASE_URL: 'https://evil.example/odata' },
    fetchImpl: impl,
    now: NOW,
  });
  const called = new URL(impl.last.url);
  assert.equal(called.hostname, 'query.ampre.ca');
  assert.equal(called.pathname, '/odata/Property');
  assert.equal(called.protocol, 'https:');
  assert.equal(impl.last.url.includes('+'), false);
  assert.equal(impl.last.url.includes('%24'), false);
  assert.match(impl.last.url, /\$filter=/);
  assert.match(impl.last.url, /%20/);
  assert.equal(impl.last.init.headers.Authorization, 'Bearer idx-token');
  assert.equal(impl.last.init.headers.Authorization.includes('vow-token'), false);
  assert.equal(impl.last.init.redirect, 'error');
  assert.equal(impl.last.init.cache, 'no-store');
  assert.equal(result.live, true);
  assert.equal(result.listings.length, 1);
  assert.equal(result.listings[0].listOfficeName, 'Example Brokerage');
  assert.equal(JSON.stringify(result).includes('idx-token'), false);
  assert.equal(JSON.stringify(result).includes('vow-token'), false);
  assert.equal(JSON.stringify(result).includes('COMMERCIAL1'), false);
  const stale = await searchActiveResidential({}, {
    env: { AMPRE_IDX_TOKEN: 'idx-token' },
    fetchImpl: feed([listing()], { date: new Date(NOW - 25 * 60 * 60 * 1000).toUTCString() }),
    now: NOW,
  });
  assert.equal(stale.available, false);
  assert.equal(stale.live, false);
  const tooMany = Array.from({ length: 101 }, (_, index) => listing({ ListingKey: 'ROW' + index }));
  const overflow = await searchActiveResidential({}, {
    env: { AMPRE_IDX_TOKEN: 'idx-token' },
    fetchImpl: feed(tooMany),
    now: NOW,
  });
  assert.equal(overflow.listings.length, 0);
  assert.equal(overflow.live, false);
  const detail = await getActiveResidentialListing('SYNTHETIC1', {
    env: { AMPRE_IDX_TOKEN: 'idx-token' },
    fetchImpl: feed([listing()]),
    now: NOW,
  });
  assert.equal(detail.listing.listOfficeName, 'Example Brokerage');
  const hidden = await getActiveResidentialListing('NOOFFICE', {
    env: { AMPRE_IDX_TOKEN: 'idx-token' },
    fetchImpl: feed([listing({ ListingKey: 'NOOFFICE', ListOfficeName: ' ' })]),
    now: NOW,
  });
  assert.equal(hidden.listing, null);
  assert.equal(hidden.live, false);
});

test('idx upstream failures log status and odata error without tokens or rows', async () => {
  const errors = [];
  const original = console.error;
  console.error = (...args) => { errors.push(args.map(String).join(' ')); };
  try {
    const failed = await searchActiveResidential({}, {
      env: { AMPRE_IDX_TOKEN: 'idx-secret-token', TREB_VOW_TOKEN: 'vow-secret-token' },
      fetchImpl: async () => ({
        ok: false,
        status: 401,
        headers: { get: () => null },
        json: async () => ({
          error: { code: 'AuthDenied', message: 'Token rejected' },
          value: [{ UnparsedAddress: '9 Secret Road', ListingKey: 'SECRETROW' }],
        }),
      }),
      now: NOW,
    });
    assert.equal(failed.available, false);
    assert.equal(failed.live, false);
    assert.equal(failed.count, 0);
    assert.equal(failed.reason, 'upstream');
    const log = errors.join('\n');
    assert.match(log, /"status":401/);
    assert.match(log, /AuthDenied/);
    assert.match(log, /Token rejected/);
    assert.equal(log.includes('idx-secret-token'), false);
    assert.equal(log.includes('vow-secret-token'), false);
    assert.equal(log.includes('9 Secret Road'), false);
    assert.equal(log.includes('SECRETROW'), false);
    assert.equal(log.includes('Authorization'), false);
  } finally {
    console.error = original;
  }
});

test('sold detail and blocked export audits keep keys and drop secrets', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-vow-audit-'));
  const event = await appendVowAudit({
    directory,
    action: 'vow.detail',
    actor: 'alex@primebrokerage.ca',
    role: 'agent',
    detail: { listingKey: 'SYNTHETIC1', count: 1, ip: '203.0.113.10', sessionId: 'session-1', password: 'secret', token: 'synthetic-token', remarks: { address: '1 Synthetic Street' } },
  });
  assert.equal(event.detail.listingKey, 'SYNTHETIC1');
  assert.equal(event.detail.password, undefined);
  assert.equal(event.detail.token, undefined);
  assert.equal(event.detail.remarks, undefined);
  const stored = JSON.stringify(await readVowAudit(directory));
  assert.equal(stored.includes('secret'), false);
  assert.equal(stored.includes('synthetic-token'), false);
  const sold = await fs.readFile('app/sold/page.tsx', 'utf8');
  const exported = await fs.readFile('app/api/sold/export/route.ts', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const search = await fs.readFile('components/HomeSearch.tsx', 'utf8');
  assert.match(sold, /vow\.detail/);
  assert.match(exported, /vow\.export\.blocked/);
  assert.match(exported, /clientAddress/);
  assert.doesNotMatch(home, /fetched live/);
  assert.doesNotMatch(home, /Real MLS/);
  const notices = await fs.readFile('components/LegalFinePrint.tsx', 'utf8');
  assert.match(await fs.readFile('app/layout.tsx', 'utf8'), /LegalFinePrint/);
  assert.match(notices, /VOW_RELIABLE_NOTICE/);
  assert.match(notices, /VOW_BONA_FIDE_NOTICE/);
  assert.match(notices, /VOW_NOT_FULL_ACCESS_NOTICE/);
  assert.match(notices, /VOW_COPYRIGHT_NOTICE/);
  const listings = await fs.readFile('lib/active-listings.mjs', 'utf8');
  assert.equal(listings.includes('TREB_VOW_TOKEN'), false);
  assert.match(listings, /AMPRE_IDX_TOKEN/);
  const example = await fs.readFile('.env.example', 'utf8');
  const compliance = await fs.readFile('docs/vow-compliance.md', 'utf8');
  assert.match(example, /^AMPRE_IDX_TOKEN=$/m);
  assert.match(compliance, /AMPRE_IDX_TOKEN/);
  assert.doesNotMatch(search, /fetched live/);
  assert.doesNotMatch(search, /Real MLS/);
  await fs.rm(directory, { recursive: true, force: true });
});
