import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { allPages } from '../lib/seo-catalog.mjs';
import { visibleHeading } from '../lib/page-heading.mjs';
import { slashlessApiRewrite } from '../lib/api-rewrite.mjs';
import { soldGet } from '../lib/vow-member-routes.mjs';
import { createVowAccounts } from '../lib/vow-accounts.mjs';
import { VOW_PRIVACY_VERSION, VOW_TERMS_DIGEST, VOW_TERMS_TEXT, VOW_TERMS_VERSION } from '../lib/vow-terms.mjs';

function specHeadings(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(cell); cell = ''; }
    else if (char === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (char !== '\r') cell += char;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  const [header, ...body] = rows.filter(item => item.some(value => value !== ''));
  const urlIndex = header.indexOf('url');
  const h1Index = header.indexOf('h1');
  const specs = new Map();
  for (const item of body) {
    const raw = item[urlIndex] || '';
    if (!raw) continue;
    specs.set(raw.endsWith('/') ? raw : raw + '/', item[h1Index] || '');
  }
  return specs;
}

test('town page headings follow the spec row or the title phrase', async () => {
  const specs = specHeadings(await fs.readFile('content/seo/p1-onpage-specs.csv', 'utf8'));
  const towns = allPages().filter(page => page.pageTemplate === 'community_hub' || page.pageTemplate === 'community_asset');
  assert.ok(towns.length > 20);
  for (const page of towns) {
    const heading = visibleHeading(page);
    const specified = specs.get(page.path);
    if (specified) assert.equal(heading, specified, page.path);
    else assert.equal(heading, page.title.split('|')[0].trim(), page.path);
  }
  assert.equal(visibleHeading(allPages().find(page => page.path === '/bayfield/residential/')), 'Bayfield Resale Homes');
  assert.equal(visibleHeading(allPages().find(page => page.path === '/grand-bend/')), 'Grand Bend Homes for Sale');
  assert.equal(visibleHeading(allPages().find(page => page.path === '/london/')), 'London Homes for Sale');
  assert.equal(visibleHeading(allPages().find(page => page.path === '/exeter/')), 'Exeter Homes for Sale');
});

test('signed-out sold routes and area markup carry no feed rows', async () => {
  assert.equal(slashlessApiRewrite('/api/sold'), '/api/sold/');
  assert.equal(slashlessApiRewrite('/api/sold/'), '');
  assert.equal(slashlessApiRewrite('/api/health'), '/api/health/');
  const middleware = await fs.readFile('middleware.ts', 'utf8');
  assert.ok(middleware.indexOf('slashlessApiRewrite') < middleware.indexOf('308'));
  for (const url of ['http://127.0.0.1/api/sold', 'http://127.0.0.1/api/sold/']) {
    const response = await soldGet(new Request(url));
    assert.ok(response.status === 401 || response.status === 403, url + ' ' + response.status);
    const body = await response.text();
    assert.equal(body.includes('ClosePrice'), false);
    assert.equal(body.includes('ListingKey'), false);
    assert.equal(body.includes('data-listing-card'), false);
    assert.equal(/\$[0-9]/.test(body), false);
  }
  const nearby = await fs.readFile('lib/sold-gate.mjs', 'utf8');
  const placeholder = nearby.slice(nearby.indexOf('function SoldGatePlaceholder'));
  assert.match(await fs.readFile('components/SoldNearby.tsx', 'utf8'), /return <SoldGatePlaceholder/);
  for (const banned of ['ClosePrice', 'ListingKey', 'data-listing-card', 'UnparsedAddress', 'StreetNumber', 'ListPrice', 'sold-price']) {
    assert.equal(placeholder.includes(banned), false, banned);
  }
  assert.match(placeholder, /data-sold-gate': 'signed-out'/);
  assert.match(placeholder, /Recently sold nearby/);
  assert.doesNotMatch(placeholder, /\$[0-9]/);
  const sold = await fs.readFile('app/sold/page.tsx', 'utf8');
  assert.match(sold, /!session \? <MemberSoldSignIn/);
  const login = sold.slice(0, sold.indexOf('async function Results'));
  assert.doesNotMatch(login, /sold-card|ClosePrice|data-listing-card|ListingKey/);
  const areaFiles = [
    'components/AreaPilot.tsx',
    'components/CommunityPilot.tsx',
    'app/waterfront/page.tsx',
    'components/pilots/byron.tsx',
    'components/pilots/bayfield-homes.tsx',
    'components/pilots/grand-bend-homes.tsx',
    'components/pilots/london-commercial.tsx',
    'components/pilots/goderich-waterfront.tsx',
    'components/pilots/huron-county-farms.tsx',
    'components/pilots/south-huron-farms.tsx',
  ];
  for (const file of areaFiles) {
    const source = await fs.readFile(file, 'utf8');
    assert.match(source, /SoldNearby|AreaPilot/);
    assert.doesNotMatch(source, /ClosePrice|ListingKey|data-listing-card/);
  }
});

test('a verification link signs in with the password chosen at registration', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'vow-passwordless-'));
  let token = '';
  const store = createVowAccounts({
    directory,
    termsVersion: VOW_TERMS_VERSION,
    privacyVersion: VOW_PRIVACY_VERSION,
    termsDigest: VOW_TERMS_DIGEST,
    consumerAccessApproved: true,
    sendVerification: async message => { token = message.token; },
  });
  const viewed = await store.recordTermsView(VOW_TERMS_TEXT);
  await store.requestVerification({
    name: 'Synthetic Consumer',
    email: 'synthetic@example.invalid',
    phone: '5195550100',
    password: 'Later-preview-1',
    termsAccepted: true,
    privacyAccepted: true,
    bonaFideInterest: true, consumerAttestation: true,
    relationshipAcknowledged: true,
    portalServiceAcknowledged: true,
    termsReceipt: viewed.receipt,
    marketingConsent: false,
  });
  const session = await store.completeVerification(token);
  const raw = await fs.readFile(path.join(directory, 'accounts.json'), 'utf8');
  const account = JSON.parse(raw).accounts[0];
  assert.match(account.password.hash, /^[a-f0-9]{128}$/);
  assert.equal(raw.includes('Later-preview-1'), false);
  assert.equal(account.termsVersion, VOW_TERMS_VERSION);
  assert.equal(typeof account.termsAcceptedAt, 'number');
  assert.equal(account.marketingConsent, false);
  assert.equal(account.verified, true);
  const active = await store.resolveSession(session.sessionToken);
  assert.equal(active.role, 'client');
  await store.setPassword(session.sessionToken, 'Later-preview-2');
  const after = JSON.parse(await fs.readFile(path.join(directory, 'accounts.json'), 'utf8'));
  assert.match(after.accounts[0].password.hash, /^[a-f0-9]{128}$/);
  assert.equal(JSON.stringify(after).includes('Later-preview-2'), false);
});

test('round 8 visitor copy stays on the decided words', async () => {
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const form = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  const inquiry = await fs.readFile('components/SpecialistInquiry.tsx', 'utf8');
  const reviews = await fs.readFile('components/ReviewsBlock.tsx', 'utf8');
  const account = await fs.readFile('components/AccountDesk.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  const buyers = await fs.readFile('app/buyers/page.tsx', 'utf8');
  assert.match(home, /Search active listings from brokerages across Ontario, or ask our team to look for you\./);
  assert.match(buyers, /Search active listings from brokerages across Ontario on the list or map\./);
  assert.doesNotMatch(buyers, /Enter an address, city, or postal code\./);
  assert.doesNotMatch(buyers, /Search active listings from brokerages across Ontario, or ask our team to look for you\./);
  assert.doesNotMatch(home, /Search PRIME's/);
  assert.doesNotMatch(buyers, /Search PRIME's/);
  assert.doesNotMatch(home, /This is not full MLS/);
  assert.doesNotMatch(home, /Request a valuation/);
  assert.doesNotMatch(home, /One conversation/);
  assert.doesNotMatch(home, /Talk to a PRIME agent/);
  assert.match(home, /Talk to a specialist/);
  assert.equal((home.match(/<h1/g) || []).length, 1);
  assert.match(css, /\.hc-search-meta \{[^}]*text-transform: none/);
  assert.match(inquiry, /Also tell me about new listings here \(a person emails you\)/);
  assert.match(reviews, /5\.0 from 142 Google reviews/);
  assert.match(reviews, /Reviews from Google/);
  assert.match(form, /Send me my value range/);
  assert.doesNotMatch(form, /Want a full pricing plan instead/);
  assert.match(form, /Request this time/);
  assert.match(form, /call_time_selected/);
  assert.doesNotMatch(form, /session-step/);
  assert.match(form, /VALUE_RANGE_PROMISE/);
  assert.match(form, /\{VALUE_RANGE_PROMISE\}/);
  const offer = await fs.readFile('lib/seller-copy.mjs', 'utf8');
  assert.match(offer, /A PRIME local specialist is reviewing your home now and will reach out shortly with your value range/);
  assert.match(offer, /A proper opinion of value/);
  assert.match(offer, /Your pricing strategy/);
  assert.match(offer, /Your timeline and net proceeds estimate/);
  assert.doesNotMatch(offer, /Your buyer profile|Your marketing preview|Bonus: the PRIME Seller Prep Checklist/);
  assert.doesNotMatch(account, /Password \(required/);
  assert.match(account, /name="terms"/);
  assert.match(account, /name="privacy"/);
  assert.match(account, /name="bonaFide"/);
  assert.match(account, /name="relationship"/);
  assert.match(account, /name="marketing"/);
  assert.match(account, /href="\/alerts\/"/);
  assert.match(await fs.readFile('components/pilots/byron.tsx', 'utf8'), /areaFaqs\('Byron'\)/);
  assert.match(await fs.readFile('app/waterfront/page.tsx', 'utf8'), /areaFaqs\('Waterfront'\)/);
  assert.match(await fs.readFile('lib/area-loaders.mjs', 'utf8'), /exeter:/);
  assert.match(await fs.readFile('components/CommunityPilot.tsx', 'utf8'), /areaFaqs\(name\)/);
  assert.match(await fs.readFile('components/CommunityPilot.tsx', 'utf8'), /farms/);
});
