import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createVowAccounts } from '../lib/vow-accounts.mjs';
import { VOW_PRIVACY_VERSION, VOW_TERMS_DIGEST, VOW_TERMS_TEXT, VOW_TERMS_VERSION } from '../lib/vow-terms.mjs';
import { accountOriginAllowed, consumerEmailAllowed } from '../lib/consumer-portal.mjs';
import { consumerRegistrationEnabled as policyFlag } from '../lib/vow-policy.mjs';
import { routeLead } from '../lib/leads.mjs';
import { assetPageCopy } from '../lib/asset-page-copy.mjs';
import { qualifiedAssetPaths, resetQualifiedAssetCache } from '../lib/asset-qualify.mjs';
import { allPages } from '../lib/seo-catalog.mjs';
import { auditCtaGroups, buyerSellerCtaErrors, duplicateDestinationsInSections } from '../lib/cta-audit.mjs';

const PASSWORD = 'Local-preview-1';

test('terms acceptance, timeout and audit', async () => {
  assert.equal(policyFlag(), true);
  assert.equal(consumerEmailAllowed('alex@primebrokerage.ca'), true);
  assert.equal(consumerEmailAllowed('synthetic@example.invalid'), true);
  assert.equal(consumerEmailAllowed('agent@remax.ca'), false);
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'vow-consumer-'));
  let now = 1_700_000_000_000;
  let token = '';
  const store = createVowAccounts({
    directory,
    termsVersion: VOW_TERMS_VERSION,
    privacyVersion: VOW_PRIVACY_VERSION,
    termsDigest: VOW_TERMS_DIGEST,
    now: () => now,
    consumerAccessApproved: true,
    sendVerification: async message => { token = message.token; },
  });
  await assert.rejects(
    () => store.requestVerification({ name: 'Synthetic Consumer', email: 'synthetic@example.invalid', termsAccepted: true, privacyAccepted: true, bonaFideInterest: true, consumerAttestation: true, relationshipAcknowledged: true, portalServiceAcknowledged: true }),
    error => error.status === 400,
  );
  const viewed = await store.recordTermsView(VOW_TERMS_TEXT);
  await store.requestVerification({
    name: 'Synthetic Consumer',
    email: 'synthetic@example.invalid',
    phone: '5195550100',
    password: PASSWORD,
    termsAccepted: true,
    privacyAccepted: true,
    bonaFideInterest: true, consumerAttestation: true,
    relationshipAcknowledged: true,
    portalServiceAcknowledged: true,
    termsReceipt: viewed.receipt,
    city: 'Grand Bend',
    asset: 'waterfront',
    sourcePage: '/areas/grand-bend-homes/',
    marketingConsent: false,
  });
  const session = await store.completeVerification(token);
  const raw = await fs.readFile(path.join(directory, 'accounts.json'), 'utf8');
  assert.equal(raw.includes(PASSWORD), false);
  assert.match(raw, /"hash":"[a-f0-9]{128}"/);
  const state = JSON.parse(raw);
  const account = state.accounts[0];
  assert.equal(account.marketingConsent, false);
  assert.equal(account.termsVersion, VOW_TERMS_VERSION);
  assert.equal(typeof account.termsAcceptedAt, 'number');
  assert.equal(account.verified, true);
  const active = await store.resolveSession(session.sessionToken, 'sold.search.requested');
  assert.equal(active.role, 'client');
  assert.ok(active.permissions.includes('vow:consumer:sold'));
  assert.ok(state.audit.some(event => event.action === 'account.verified'));
  now += 60 * 60 * 1000;
  assert.equal(await store.resolveSession(session.sessionToken), null);
  const after = JSON.parse(await fs.readFile(path.join(directory, 'accounts.json'), 'utf8'));
  assert.ok(after.audit.some(event => event.action === 'session.expired' && event.reason === 'inactivity'));
  assert.equal(JSON.stringify(after.audit).includes(PASSWORD), false);
});

test('a verified account is tagged for follow up without an owner', () => {
  const route = routeLead({
    kind: 'portal',
    intent: 'general',
    asset: 'recreational',
    assetClass: 'waterfront',
    city: 'Grand Bend',
    sourcePage: '/areas/grand-bend-homes/',
    name: 'Synthetic Consumer',
    email: 'synthetic@example.invalid',
  });
  assert.ok(route.tags.includes('Website account'));
  assert.ok(route.tags.includes('Grand Bend'));
  assert.ok(route.tags.includes('waterfront'));
  assert.ok(route.tags.includes('/areas/grand-bend-homes/'));
  assert.equal(route.tags.includes('assignedTo'), false);
});

test('signed-out sold markup and the soft gate do not carry sold records', async () => {
  const nearby = await fs.readFile('components/SoldNearby.tsx', 'utf8');
  const placeholder = await fs.readFile('lib/sold-gate.mjs', 'utf8');
  assert.match(nearby, /SoldGatePlaceholder/);
  assert.match(placeholder, /Create free account/);
  assert.match(placeholder, /See what similar /);
  assert.doesNotMatch(placeholder, /Sign in free/);
  assert.doesNotMatch(placeholder, /soldPrice|ClosePrice|\$[0-9]/);
  const gate = await fs.readFile('components/ViewGate.tsx', 'utf8');
  assert.match(gate, /prime-detail-views/);
  assert.match(gate, /prime-gate-day/);
  assert.match(gate, /Not now/);
  assert.match(gate, /seen >= 3/);
  const accountRoute = await fs.readFile('app/api/account/[action]/route.ts', 'utf8');
  assert.match(accountRoute, /assertVowRateLimit/);
  assert.equal(accountRoute.includes('/export'), false);
  const soldExport = await fs.readFile('app/api/sold/export/route.ts', 'utf8');
  assert.match(soldExport, /status: 403/);
});

test('area templates keep one contact form and CTA groups do not repeat a destination', async () => {
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  assert.equal((pilot.match(/<SpecialistInquiry/g) || []).length, 1);
  assert.equal(pilot.includes('SaveSearch'), false);
  assert.equal(pilot.includes('Ask the PRIME team'), false);
  assert.match(pilot, /data-cta-group="hero"/);
  const files = [
    'components/AreaPilot.tsx',
    'components/PlatformLanding.tsx',
    'components/HomeSearch.tsx',
    'components/MobileActionBar.tsx',
    'app/page.tsx',
  ];
  const problems = [];
  for (const file of files) {
    const result = auditCtaGroups(await fs.readFile(file, 'utf8'));
    assert.ok(result.groups >= 1, file);
    problems.push(...result.errors.map(error => file + ' ' + error));
  }
  assert.deepEqual(problems, []);
  const sample = '<section><a class="button" href="/contact/">Ask</a><a class="button" href="/contact/">Ask again</a></section>';
  assert.deepEqual(duplicateDestinationsInSections(sample), ['section 1 repeats /contact/']);
  assert.deepEqual(duplicateDestinationsInSections('<section><a href="/a">One</a><a href="/b">Two</a></section>'), []);
  assert.deepEqual(duplicateDestinationsInSections('<aside><a class="button" href="/account/?intent=sold">One</a><a class="button" href="/account/?intent=similar">Two</a></aside>'), ['section 1 repeats /account']);
  const templates = [
    'components/AreaPilot.tsx',
    'components/PlatformLanding.tsx',
    'components/HomeSearch.tsx',
    'components/MobileActionBar.tsx',
    'components/Chrome.tsx',
    'components/SoldNearby.tsx',
    'components/SoldPrompt.tsx',
    'components/ListingActions.tsx',
    'components/ValuationForm.tsx',
    'app/page.tsx',
    'app/sellers/page.tsx',
    'app/home-valuation/page.tsx',
    'app/alerts/page.tsx',
    'app/new-development/page.tsx',
    'app/farms/page.tsx',
    'app/commercial/page.tsx',
    'app/waterfront/page.tsx',
    'app/recreational/page.tsx',
  ];
  const repeated = [];
  const roleErrors = [];
  for (const file of templates) {
    const source = await fs.readFile(file, 'utf8');
    const found = duplicateDestinationsInSections(source);
    repeated.push(...found.map(error => file + ' ' + error));
    roleErrors.push(...buyerSellerCtaErrors(source).map(error => file + ' ' + error));
  }
  assert.deepEqual(repeated, []);
  assert.deepEqual(roleErrors, []);
  const home = await fs.readFile('app/page.tsx', 'utf8');
  assert.doesNotMatch(home, /For buyers/);
  assert.doesNotMatch(home, /Ask PRIME to watch this/);
});

test('templated area pages use unique titles and only count aggregate matches', async () => {
  const assets = allPages().filter(page => page.pageTemplate === 'community_asset');
  const titles = new Set();
  const descriptions = new Set();
  for (const page of assets) {
    const copy = assetPageCopy(page);
    assert.ok(copy.title.length <= 60, copy.title);
    assert.ok(copy.description.length >= 130 && copy.description.length <= 155, page.path + ' ' + copy.description.length);
    assert.equal(titles.has(copy.title), false, copy.title);
    assert.equal(descriptions.has(copy.description), false, page.path);
    titles.add(copy.title);
    descriptions.add(copy.description);
    if (page.containedIn) assert.match(copy.intro, new RegExp(page.containedIn));
  }
  resetQualifiedAssetCache();
  const paths = await qualifiedAssetPaths({
    env: { AMPRE_IDX_TOKEN: 'synthetic-not-real' },
    fetchImpl: async url => {
      const text = decodeURIComponent(String(url));
      const count = /PropertyType eq 'Farm'|PropertyType eq 'Commercial'|Vacant Land/.test(text) ? 1 : 5;
      return { ok: true, json: async () => ({ '@odata.count': count, value: [{ ListingKey: 'DO-NOT-KEEP' }] }) };
    },
  });
  assert.ok(paths.length > 0);
  assert.equal(paths.includes('/grand-bend/residential/'), true);
  assert.equal(paths.includes('/bayfield/residential/'), true);
  assert.equal(paths.some(path => path.endsWith('/waterfront/')), false);
  assert.equal(JSON.stringify(paths).includes('DO-NOT-KEEP'), false);
  resetQualifiedAssetCache();
});

test('account posts are accepted from the host that served the page', () => {
  const headers = origin => ({
    get(name) {
      const key = name.toLowerCase();
      if (key === 'origin') return origin;
      if (key === 'x-forwarded-proto') return 'https';
      if (key === 'x-forwarded-host') return 'prime-website-backend.onrender.com';
      return '';
    },
  });
  const request = { headers: headers('https://prime-website-backend.onrender.com') };
  assert.equal(accountOriginAllowed('https://prime-website-backend.onrender.com', request, {}), true);
  assert.equal(accountOriginAllowed('https://prototype.primebrokerage.ca', request, {}), true);
  assert.equal(accountOriginAllowed('https://example.invalid', request, {}), false);
});
