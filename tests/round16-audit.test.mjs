import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createVowAccounts } from '../lib/vow-accounts.mjs';
import { VOW_PRIVACY_VERSION, VOW_TERMS_DIGEST, VOW_TERMS_TEXT, VOW_TERMS_VERSION } from '../lib/vow-terms.mjs';
import { FEED_FRESHNESS_MS } from '../lib/vow-policy.mjs';
import { soldGateResult } from '../scripts/smoke.mjs';

const DAY = 86400000;

test('registration stores the relationship and terms timestamps', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'vow-consent-'));
  let token = '';
  const now = 1_700_000_000_000;
  const store = createVowAccounts({
    directory,
    termsVersion: VOW_TERMS_VERSION,
    privacyVersion: VOW_PRIVACY_VERSION,
    termsDigest: VOW_TERMS_DIGEST,
    consumerAccessApproved: true,
    now: () => now,
    sendVerification: async message => { token = message.token; },
  });
  const viewed = await store.recordTermsView(VOW_TERMS_TEXT);
  await assert.rejects(() => store.requestVerification({
    name: 'Synthetic Consumer',
    email: 'synthetic@example.invalid',
    termsAccepted: true,
    privacyAccepted: true,
    bonaFideInterest: true, consumerAttestation: true,
    relationshipAcknowledged: false,
    portalServiceAcknowledged: true,
    termsReceipt: viewed.receipt,
  }), error => error.status === 400);
  const viewedAgain = await store.recordTermsView(VOW_TERMS_TEXT);
  await store.requestVerification({
    name: 'Synthetic Consumer',
    email: 'synthetic@example.invalid',
    password: 'Local-preview-1',
    termsAccepted: true,
    privacyAccepted: true,
    bonaFideInterest: true, consumerAttestation: true,
    relationshipAcknowledged: true,
    portalServiceAcknowledged: true,
    termsReceipt: viewedAgain.receipt,
  });
  const session = await store.completeVerification(token);
  const state = JSON.parse(await fs.readFile(path.join(directory, 'accounts.json'), 'utf8'));
  const account = state.accounts[0];
  assert.equal(typeof account.relationshipAcknowledgedAt, 'number');
  assert.equal(account.termsAcceptedAt, account.relationshipAcknowledgedAt);
  assert.equal(account.privacyAcceptedAt, account.relationshipAcknowledgedAt);
  assert.equal(account.acceptanceExpiresAt - account.relationshipAcknowledgedAt, 90 * DAY);
  assert.equal(account.consentHistory[0].relationshipAcknowledged, true);
  assert.ok(session.expiresAt - now < 90 * DAY);
  assert.equal((await store.resolveSession(session.sessionToken)).role, 'client');
});

test('a passwordless sign-in must be accepted again after 90 days', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'vow-reverify-'));
  let token = '';
  let now = 1_700_000_000_000;
  const store = createVowAccounts({
    directory,
    termsVersion: VOW_TERMS_VERSION,
    privacyVersion: VOW_PRIVACY_VERSION,
    termsDigest: VOW_TERMS_DIGEST,
    consumerAccessApproved: true,
    now: () => now,
    sessionLifetime: 100 * DAY,
    sendVerification: async message => { token = message.token; },
  });
  const open = async () => {
    const viewed = await store.recordTermsView(VOW_TERMS_TEXT);
    await store.requestVerification({
      name: 'Synthetic Consumer',
      email: 'synthetic@example.invalid',
      password: 'Local-preview-1',
      termsAccepted: true,
      privacyAccepted: true,
      bonaFideInterest: true, consumerAttestation: true,
      relationshipAcknowledged: true,
      portalServiceAcknowledged: true,
      termsReceipt: viewed.receipt,
    });
    return store.completeVerification(token);
  };
  const first = await open();
  assert.ok(first.expiresAt - now < 90 * DAY);
  const link = await store.requestMagicLink('synthetic@example.invalid');
  assert.equal(typeof link.token, 'string');
  assert.equal(link.reverify, undefined);
  now += 90 * DAY;
  assert.equal(await store.resolveSession(first.sessionToken), null);
  const expired = await store.requestMagicLink('synthetic@example.invalid');
  assert.equal(expired.reverify, true);
  assert.equal(expired.token, undefined);
  const second = await open();
  assert.equal((await store.resolveSession(second.sessionToken)).role, 'client');
});

test('approved terms and privacy pages are linked without a draft banner', async () => {
  const terms = await fs.readFile('app/vow-terms/page.tsx', 'utf8');
  const privacy = await fs.readFile('app/prime-privacy-policy/page.tsx', 'utf8');
  const policy = await fs.readFile('public/privacy.json', 'utf8');
  const account = await fs.readFile('components/AccountDesk.tsx', 'utf8');
  const footer = await fs.readFile('components/Chrome.tsx', 'utf8');
  const board = await fs.readFile('components/AreaBoard.tsx', 'utf8');
  const idx = await fs.readFile('lib/active-listings.mjs', 'utf8');
  assert.equal(terms.includes('Pending Justin'), false);
  assert.equal(terms.includes('data-draft'), false);
  assert.equal(privacy.includes('Pending Justin'), false);
  assert.equal(privacy.includes('data-draft'), false);
  assert.match(terms, /VOW_TERMS_TEXT/);
  assert.match(VOW_TERMS_TEXT, /no more than 90 days/);
  assert.match(VOW_TERMS_TEXT, /any AI system or technology/);
  assert.match(policy, /Privacy Officer/);
  assert.match(policy, /December 15, 2026/);
  assert.equal(policy.includes('business-grade AI'), false);
  assert.match(account, /Choose a password of 8 to 128 characters/);
  assert.equal(account.includes('A password is optional'), false);
  assert.match(account, /name="terms"/);
  assert.match(account, /name="relationship"/);
  assert.match(account, /lawful broker-consumer relationship/);
  assert.match(account, /href="\/vow-terms\/"/);
  assert.match(account, /href="\/prime-privacy-policy\/"/);
  assert.match(account, /90 days/);
  assert.match(footer, /\/vow-terms/);
  assert.match(footer, /\/privacy-policy\//);
  assert.match(board, /Listing brokerage: \{card\.listOfficeName\}/);
  assert.match(board, /deemed reliable but is not guaranteed/);
  assert.match(idx, /cache: 'no-store'/);
  assert.match(idx, /assertFeedFresh/);
  assert.ok(FEED_FRESHNESS_MS <= 24 * 60 * 60 * 1000);
  assert.equal(terms.includes('www.primebrokerage.ca'), false);
});

test('the sold gate reports only pass or fail', () => {
  const sample = (body, status = 200) => ({ status, robots: 'noindex, nofollow', body });
  const clean = {
    health: sample('{"ok":true}'),
    home: sample('<html><meta name="robots" content="noindex"></html>'),
    soldApi: { status: 401, robots: 'noindex', body: '{"ok":false}' },
    soldApiSlash: { status: 401, robots: 'noindex', body: '{"ok":false}' },
    soldPage: sample('<html><meta name="robots" content="noindex"></html>'),
    previews: {},
  };
  assert.equal(soldGateResult(clean), 'PASS');
  assert.equal(soldGateResult({ ...clean, soldPage: sample('<article class="sold-card"></article>') }), 'FAIL');
});
