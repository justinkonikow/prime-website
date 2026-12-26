import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createVowAccounts } from '../lib/vow-accounts.mjs';
import {
  VOW_ATTESTATION_MESSAGE,
  VOW_BROKERAGE_BLOCK_MESSAGE,
  VOW_DAILY_SOLD_MESSAGE,
  VOW_REVOKED_MESSAGE,
  adminRequestAuthorized,
  competingBrokerageEmail,
  dailySoldLimit,
  primeTeamEmail,
  vowSignupDecision,
} from '../lib/vow-access.mjs';
import { consumerEmailAllowed } from '../lib/consumer-portal.mjs';

const PASSWORD = 'SYNTHETIC-r58-password';
const TERMS = 'SYNTHETIC nonbinding R58 account terms.';
const DIGEST = createHash('sha256').update(TERMS).digest('hex');

function registration(email) {
  return {
    name: 'Synthetic Consumer',
    email,
    password: PASSWORD,
    termsAccepted: true,
    privacyAccepted: true,
    bonaFideInterest: true,
    consumerAttestation: true,
    relationshipAcknowledged: true,
    portalServiceAcknowledged: true,
  };
}

async function fixture(t, extra = {}) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-r58-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const sent = [];
  let time = 1_700_000_000_000;
  const options = {
    directory,
    termsVersion: 'test-terms-1',
    privacyVersion: 'test-privacy-1',
    termsDigest: DIGEST,
    now: () => time,
    consumerAccessApproved: true,
    sendVerification: async message => sent.push(message),
    ...extra,
  };
  const store = createVowAccounts(options);
  const request = async (input) => {
    const { receipt } = await store.recordTermsView(TERMS);
    return store.requestVerification({ ...input, termsReceipt: receipt });
  };
  return { directory, sent, options, store, request, advance: n => { time += n; } };
}

test('competing brokerage domains and subdomains are blocked, including extra env domains', () => {
  assert.equal(competingBrokerageEmail('Pat@Remax.ca'), true);
  assert.equal(competingBrokerageEmail('pat@office.remax.ca'), true);
  assert.equal(competingBrokerageEmail('pat@london.kw.com'), true);
  assert.equal(competingBrokerageEmail('pat@royallepage.ca'), true);
  assert.equal(competingBrokerageEmail('pat@century21.ca'), true);
  assert.equal(competingBrokerageEmail('buyer@example.invalid'), false);
  assert.equal(competingBrokerageEmail('pat@notremax.ca'), false);
  assert.equal(primeTeamEmail('Alex@PrimeBrokerage.ca'), true);
  assert.equal(competingBrokerageEmail('alex@primebrokerage.ca'), false);
  assert.equal(consumerEmailAllowed('alex@primebrokerage.ca'), true);
  const blocked = vowSignupDecision('broker@remax.ca');
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.error, VOW_BROKERAGE_BLOCK_MESSAGE);
  assert.match(blocked.error, /home buyers and sellers/);
  assert.match(blocked.error, /MLS or Matrix/);
  const previous = process.env.VOW_BLOCKED_DOMAINS;
  process.env.VOW_BLOCKED_DOMAINS = 'rivaldesk.*, otherbroker.com';
  try {
    assert.equal(competingBrokerageEmail('a@rivaldesk.ca'), true);
    assert.equal(competingBrokerageEmail('a@team.otherbroker.com'), true);
    assert.equal(vowSignupDecision('a@rivaldesk.ca').allowed, false);
  } finally {
    if (previous === undefined) delete process.env.VOW_BLOCKED_DOMAINS;
    else process.env.VOW_BLOCKED_DOMAINS = previous;
  }
});

test('consumer VOW attestation is required and competing signups never start verification', async t => {
  const f = await fixture(t);
  await assert.rejects(
    () => f.request({ ...registration('buyer@example.invalid'), consumerAttestation: false }),
    error => error.status === 400 && error.message === VOW_ATTESTATION_MESSAGE,
  );
  assert.equal(f.sent.length, 0);
  await assert.rejects(
    () => f.request(registration('broker@office.remax.ca')),
    error => error.status === 403 && error.message === VOW_BROKERAGE_BLOCK_MESSAGE,
  );
  assert.equal(f.sent.length, 0);
  assert.deepEqual(await f.request(registration('buyer@example.invalid')), { accepted: true });
  assert.equal(f.sent.length, 1);
  const desk = await fs.readFile('components/AccountDesk.tsx', 'utf8');
  assert.match(desk, /name="consumerAttestation"/);
  assert.doesNotMatch(desk, /name="consumerAttestation"[^>]*defaultChecked/);
  assert.match(desk, /consumer looking to buy or sell real estate for personal use/);
  assert.match(desk, /VOW Terms of Use/);
  const route = await fs.readFile('app/api/account/[action]/route.ts', 'utf8');
  assert.match(route, /consumerSignupBlock/);
  assert.match(route, /consumerAttestation|requestVerification/);
});

test('daily sold-detail lookups pass under the cap and return 429 after it', async t => {
  const previous = process.env.VOW_DAILY_SOLD_LIMIT;
  process.env.VOW_DAILY_SOLD_LIMIT = '2';
  t.after(() => {
    if (previous === undefined) delete process.env.VOW_DAILY_SOLD_LIMIT;
    else process.env.VOW_DAILY_SOLD_LIMIT = previous;
  });
  const f = await fixture(t, { env: process.env });
  await f.request(registration('buyer@example.invalid'));
  const session = await f.store.verify(f.sent[0].token, PASSWORD);
  const account = await f.store.resolveSession(session.sessionToken);
  assert.equal(dailySoldLimit('client', process.env), 2);
  const under = await f.store.assertSoldLookupBudget(account.accountId);
  assert.equal(under.remaining, 2);
  await f.store.recordSoldLookups(account.accountId, ['SYNTHETIC-1']);
  const stillOpen = await f.store.assertSoldLookupBudget(account.accountId);
  assert.equal(stillOpen.used, 1);
  await f.store.recordSoldLookups(account.accountId, ['SYNTHETIC-2']);
  await assert.rejects(
    () => f.store.assertSoldLookupBudget(account.accountId),
    error => error.status === 429 && error.message === VOW_DAILY_SOLD_MESSAGE,
  );
  f.advance(24 * 60 * 60 * 1000 + 1);
  const rolled = await f.store.assertSoldLookupBudget(account.accountId);
  assert.equal(rolled.used, 0);
});

test('revoked emails cannot sign in or keep a session, and admin revoke fails closed', async t => {
  const previous = process.env.VOW_REVOKED_EMAILS;
  process.env.VOW_REVOKED_EMAILS = 'blocked@example.invalid';
  t.after(() => {
    if (previous === undefined) delete process.env.VOW_REVOKED_EMAILS;
    else process.env.VOW_REVOKED_EMAILS = previous;
  });
  const f = await fixture(t, { env: process.env });
  await assert.rejects(
    () => f.request(registration('blocked@example.invalid')),
    error => error.status === 403 && error.message === VOW_REVOKED_MESSAGE,
  );
  await f.request(registration('buyer@example.invalid'));
  const session = await f.store.verify(f.sent[0].token, PASSWORD);
  assert.equal((await f.store.resolveSession(session.sessionToken)).verified, true);
  const revoked = await f.store.setEmailRevoked('buyer@example.invalid', true);
  assert.equal(revoked.revoked, true);
  assert.equal(await f.store.resolveSession(session.sessionToken), null);
  assert.equal((await f.store.readAccess(session.sessionToken)).revoked, true);
  await assert.rejects(
    () => f.store.login('buyer@example.invalid', PASSWORD),
    error => error.status === 403 && error.message === VOW_REVOKED_MESSAGE,
  );
  await f.store.setEmailRevoked('buyer@example.invalid', false);
  const again = await f.store.login('buyer@example.invalid', PASSWORD);
  assert.equal((await f.store.resolveSession(again.sessionToken)).verified, true);

  const closed = adminRequestAuthorized(new Request('http://localhost/api/admin/vow-access', { method: 'POST' }), {});
  assert.equal(closed.ok, false);
  assert.equal(closed.status, 503);
  const unauthorized = adminRequestAuthorized(new Request('http://localhost/api/admin/vow-access', {
    method: 'POST',
    headers: { authorization: 'Bearer synthetic-admin-secret' },
  }), { ADMIN_API_SECRET: 'different-admin-secret' });
  assert.equal(unauthorized.ok, false);
  assert.equal(unauthorized.status, 401);
  const allowed = adminRequestAuthorized(new Request('http://localhost/api/admin/vow-access', {
    method: 'POST',
    headers: { authorization: 'Bearer synthetic-admin-secret' },
  }), { ADMIN_API_SECRET: 'synthetic-admin-secret' });
  assert.equal(allowed.ok, true);
  const route = await fs.readFile('app/api/admin/vow-access/route.ts', 'utf8');
  assert.match(route, /adminRequestAuthorized/);
  assert.match(route, /setEmailRevoked/);
  assert.match(route, /if \(!auth\.ok\) return json\(auth\.status/);
});

test('primebrokerage.ca verification assigns prime_agent and emits no consumer intake', async t => {
  const jobs = [];
  const f = await fixture(t, {
    deliverVerifiedAccount: async job => {
      jobs.push(job);
      return { delivered: true, reference: 'synthetic-intake' };
    },
  });
  await f.request(registration('alex@primebrokerage.ca'));
  const session = await f.store.completeVerification(f.sent[0].token);
  const account = await f.store.resolveSession(session.sessionToken);
  assert.equal(account.role, 'prime_agent');
  await f.store.deliverVerifiedIntakes();
  assert.equal(jobs.length, 0);
  const state = JSON.parse(await fs.readFile(path.join(f.directory, 'accounts.json'), 'utf8'));
  assert.equal(state.accounts[0].role, 'prime_agent');
  assert.equal(state.intakes.length, 0);
  assert.equal(dailySoldLimit('prime_agent', {}), 400);
  const desk = await fs.readFile('components/AccountDesk.tsx', 'utf8');
  assert.match(desk, /teamAccount/);
  assert.match(desk, /primebrokerage\.ca/);
  const sold = await fs.readFile('components/SoldNearby.tsx', 'utf8');
  assert.match(sold, /prime_agent/);
  assert.match(sold, /PropTx Matrix/);
  const bar = await fs.readFile('components/VowAccountBar.tsx', 'utf8');
  assert.match(bar, /PRIME team account/);
});

test('our-team cards drop corporate social icons and keep the tracked phone plus agent lead routing', async () => {
  const team = await fs.readFile('components/TeamGrid.tsx', 'utf8');
  const page = await fs.readFile('app/our-team/page.tsx', 'utf8');
  const profile = await fs.readFile('app/agents/[slug]/page.tsx', 'utf8');
  const footer = await fs.readFile('components/Chrome.tsx', 'utf8');
  assert.match(page, /TeamGrid/);
  assert.match(profile, /permanentRedirect\('\/our-team\/'\)/);
  assert.equal(team.includes('agent-social'), false);
  assert.equal(team.includes('instagram.com'), false);
  assert.equal(team.includes('youtube.com'), false);
  assert.match(team, /WEBSITE_PHONE_TEL/);
  assert.match(team, /WEBSITE_PHONE_DISPLAY/);
  assert.match(team, /agentEmail=\{agent\.email\}/);
  assert.match(team, /sourcePage="\/our-team\/"/);
  assert.match(team, /LeadForm/);
  assert.match(footer, /instagram.com\/primebrokerage\.ca/);
  assert.match(footer, /youtube.com\/@PrimeRealEstate/);
  const config = await fs.readFile('lib/site-config.ts', 'utf8');
  assert.match(config, /519-473-9992/);
  assert.match(config, /NEXT_PUBLIC_WEBSITE_PHONE/);
});
