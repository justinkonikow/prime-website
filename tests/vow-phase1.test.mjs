import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { loginMember, readMemberSession } from '../lib/member-session.mjs';
import { searchMemberSold } from '../lib/sold-search.mjs';
import { createFixtureSoldFeed } from '../lib/sold-search.mjs';
import { FIXTURE_AS_OF } from '../lib/sold-fixtures.mjs';
import { appendVowAudit, readVowAudit } from '../lib/vow-audit.mjs';
import { assertVowRateLimit, resetVowRateLimits } from '../lib/vow-rate-limit.mjs';
import {
  VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_RELIABLE_NOTICE, analyticsParamsAllowed, BULK_EXPORT_REFUSAL,
  consumerRegistrationEnabled, passwordMeetsVowPolicy, reviewerCredentials,
} from '../lib/vow-policy.mjs';
import { renderSeoPageHtml } from '../lib/seo-render.mjs';
import { pageByPath, sitemapEntries } from '../lib/seo-catalog.mjs';
import { listingJsonLd } from '../lib/structured-data.mjs';

const PASSWORD = 'Local-preview-1';
const env = { MEMBER_DEMO_PASSWORD: PASSWORD, SOLD_SEARCH_SOURCE: 'fixture' };
const now = Date.parse('2026-12-08T15:00:00Z');

test('one member inquiry returns at most 100 listings and refuses stale data', async () => {
  const session = loginMember({ email: 'alex@primebrokerage.ca', password: PASSWORD, env, now }).payload;
  const result = await searchMemberSold(
    { city: 'London', preset: '90' },
    { session, now, fetchPage: createFixtureSoldFeed(), today: FIXTURE_AS_OF, refreshedAt: now },
  );
  assert.ok(result.displayableCount <= 100);
  assert.equal(result.inquiryCap, 100);
  assert.equal(result.capped, true);
  assert.equal(result.refreshedAt, now);
  await assert.rejects(
    () => searchMemberSold(
      { city: 'London', preset: '90' },
      { session, now, fetchPage: createFixtureSoldFeed(), today: FIXTURE_AS_OF, refreshedAt: now - 25 * 60 * 60 * 1000 },
    ),
    error => error.status === 503,
  );
});

test('signed-out search is refused and public pages do not carry sold records', async () => {
  let calls = 0;
  await assert.rejects(
    () => searchMemberSold({ city: 'London' }, { session: null, now, fetchPage: async () => { calls += 1; return { value: [], count: 0 }; }, today: FIXTURE_AS_OF }),
    error => error.status === 401,
  );
  assert.equal(calls, 0);
  const html = renderSeoPageHtml(pageByPath('/grand-bend/'));
  assert.match(html, /Ask for recent Grand Bend sales/);
  assert.doesNotMatch(html, /sold-summary|TODO: approved|connected feed|Synthetic \d+/);
  assert.equal(sitemapEntries('listings').includes('/sold/'), false);
  assert.equal(sitemapEntries('core').includes('/sold/'), false);
  assert.equal(listingJsonLd({
    id: '1', address: '1 Main', price: 1, soldPrice: 1, listOfficeName: 'PRIME Real Estate Brokerage',
    internetDisplay: true, addressDisplay: true, mlsStatus: 'Sold',
  }, { LISTING_DISPLAY_APPROVED: '1' }), null);
});

test('notices, password policy, inactivity and audit logging', async () => {
  const sold = await fs.readFile('app/sold/page.tsx', 'utf8');
  assert.match(sold, /VOW_RELIABLE_NOTICE/);
  assert.match(sold, /VOW_BONA_FIDE_NOTICE/);
  assert.doesNotMatch(sold, /preview accepts a roster email/);
  assert.doesNotMatch(sold, /defaultValue="alex@primebrokerage.ca"/);
  assert.match(VOW_RELIABLE_NOTICE, /deemed reliable but is not guaranteed accurate by PROPTX/);
  assert.match(VOW_BONA_FIDE_NOTICE, /bona fide interest in the purchase, sale, or lease of real estate/);
  assert.match(VOW_COPYRIGHT_NOTICE, /PropTx Innovations Inc/);
  assert.equal(passwordMeetsVowPolicy(PASSWORD), true);
  assert.equal(passwordMeetsVowPolicy('short'), false);
  assert.equal(passwordMeetsVowPolicy('local-preview-only'), false);
  const { token } = loginMember({ email: 'alex@primebrokerage.ca', password: PASSWORD, env, now });
  assert.equal(readMemberSession(token, env, now + 60 * 60 * 1000), null);
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'vow-audit-'));
  const event = await appendVowAudit({
    directory, action: 'vow.login', actor: 'alex@primebrokerage.ca', role: 'agent', detail: { password: 'nope', city: 'London' },
  });
  assert.equal(event.detail.password, undefined);
  assert.equal(event.detail.city, 'London');
  const stored = await readVowAudit(directory);
  assert.equal(stored.length, 1);
  assert.equal(JSON.stringify(stored).includes('nope'), false);
});

test('reviewer access comes only from the environment and consumer registration stays off', async () => {
  assert.equal(consumerRegistrationEnabled(), false);
  assert.equal(reviewerCredentials({}), null);
  const reviewerEnv = {
    ...env,
    PROPTX_REVIEWER_EMAIL: 'compliance@example.com',
    PROPTX_REVIEWER_PASSWORD: 'Review-access-1',
  };
  const { payload } = loginMember({ email: 'compliance@example.com', password: 'Review-access-1', env: reviewerEnv, now });
  assert.equal(payload.role, 'reviewer');
  assert.equal(payload.purpose, 'compliance-review');
  const source = await fs.readFile('scripts/provision-vow-reviewer.mjs', 'utf8');
  assert.equal(source.includes('Review-access-1'), false);
  assert.equal(source.includes('compliance@example.com'), false);
  assert.throws(() => reviewerCredentials({ PROPTX_REVIEWER_EMAIL: 'compliance@example.com', PROPTX_REVIEWER_PASSWORD: 'short' }), error => error.status === 503);
});

test('bulk export is refused, searches are rate limited, and analytics cannot carry listing fields', async () => {
  const route = await fs.readFile('app/api/sold/export/route.ts', 'utf8');
  assert.match(route, /status: 403/);
  assert.match(route, /BULK_EXPORT_REFUSAL/);
  assert.match(BULK_EXPORT_REFUSAL, /not permitted/);
  resetVowRateLimits();
  assert.doesNotThrow(() => assertVowRateLimit({ key: 'phase1', limit: 2, windowMs: 1000, now: 1 }));
  assert.doesNotThrow(() => assertVowRateLimit({ key: 'phase1', limit: 2, windowMs: 1000, now: 1 }));
  assert.throws(() => assertVowRateLimit({ key: 'phase1', limit: 2, windowMs: 1000, now: 1 }), error => error.status === 429);
  assert.equal(analyticsParamsAllowed({ page_template: 'community_hub', community: 'grand-bend' }), true);
  assert.equal(analyticsParamsAllowed({ listingId: 'ABC', price: 10 }), false);
  const analytics = await fs.readFile('components/AnalyticsGate.tsx', 'utf8');
  assert.match(analytics, /\/sold/);
});
