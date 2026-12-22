import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import {
  ACTIVE_LISTING_CACHE_FRESH_MS,
  ACTIVE_LISTING_CACHE_MAX,
  ACTIVE_LISTING_CACHE_STALE_MS,
  activeListingCacheSize,
  activeListingQuery,
  clearActiveListingCache,
  normalizeListingCacheKey,
  searchActiveListings,
} from '../lib/active-listings.mjs';
import { areaFaqs } from '../lib/area-faqs.mjs';

const NOW = Date.parse('2026-12-18T15:00:00Z');
const ENV = { AMPRE_IDX_TOKEN: 'fixture-token' };

function listing(overrides = {}) {
  return {
    ListingKey: 'HOMEKEY1',
    ListingId: 'HOMEKEY1',
    StandardStatus: 'Active',
    MlsStatus: 'Active',
    TransactionType: 'For Sale',
    PropertyType: 'Residential',
    PropertySubType: 'Residential',
    InternetEntireListingDisplayYN: true,
    InternetAddressDisplayYN: true,
    ListOfficeName: 'Example Brokerage',
    ListAgentFullName: 'Synthetic Agent',
    ListPrice: 500000,
    UnparsedAddress: '12 Synthetic Street',
    StreetNumber: '12',
    StreetName: 'Synthetic',
    City: 'London',
    PostalCode: 'Z9Z 9Z9',
    BedroomsTotal: 3,
    BathroomsTotalInteger: 2,
    ModificationTimestamp: new Date(NOW).toISOString(),
    ...overrides,
  };
}

function feed(rows, counter) {
  return async () => {
    counter.calls += 1;
    return {
      ok: true,
      status: 200,
      headers: { get: name => name.toLowerCase() === 'date' ? new Date(NOW).toUTCString() : null },
      json: async () => ({ value: rows, '@odata.count': rows.length }),
    };
  };
}

test('repeat identical listing queries reuse the short TTL cache', async () => {
  clearActiveListingCache();
  const counter = { calls: 0 };
  const options = { env: ENV, fetchImpl: feed([listing()], counter), now: NOW };
  const first = await searchActiveListings({ q: '12 Synthetic', asset: 'all', transaction: 'all' }, options);
  const second = await searchActiveListings({ q: '12 Synthetic', asset: 'all', transaction: 'all' }, options);
  assert.equal(first.available, true);
  assert.equal(second.available, true);
  assert.equal(counter.calls, 1);
  assert.equal(ACTIVE_LISTING_CACHE_FRESH_MS, 90 * 1000);
  assert.equal(ACTIVE_LISTING_CACHE_STALE_MS, 300 * 1000);
  clearActiveListingCache();
});

test('concurrent identical listing queries share one upstream fetch', async () => {
  clearActiveListingCache();
  let calls = 0;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const fetchImpl = async () => {
    calls += 1;
    await gate;
    return {
      ok: true,
      status: 200,
      headers: { get: name => name.toLowerCase() === 'date' ? new Date(NOW).toUTCString() : null },
      json: async () => ({ value: [listing()], '@odata.count': 1 }),
    };
  };
  const options = { env: ENV, fetchImpl, now: NOW };
  const pending = Promise.all([
    searchActiveListings({ city: 'London', asset: 'residential', transaction: 'sale' }, options),
    searchActiveListings({ city: 'London', asset: 'residential', transaction: 'sale' }, options),
    searchActiveListings({ city: 'London', asset: 'residential', transaction: 'sale' }, options),
  ]);
  await Promise.resolve();
  release();
  const results = await pending;
  assert.equal(calls, 1);
  assert.equal(results.every(result => result.available === true), true);
  clearActiveListingCache();
});

test('listing cache evicts the oldest entry after the bounded size', async () => {
  clearActiveListingCache();
  const counter = { calls: 0 };
  const fetchImpl = feed([listing()], counter);
  for (let index = 0; index < ACTIVE_LISTING_CACHE_MAX + 1; index += 1) {
    await searchActiveListings({ q: 'Cache Fixture ' + index, asset: 'all', transaction: 'all' }, { env: ENV, fetchImpl, now: NOW });
  }
  assert.equal(activeListingCacheSize() <= ACTIVE_LISTING_CACHE_MAX, true);
  assert.equal(ACTIVE_LISTING_CACHE_MAX, 300);
  const before = counter.calls;
  await searchActiveListings({ q: 'Cache Fixture 0', asset: 'all', transaction: 'all' }, { env: ENV, fetchImpl, now: NOW });
  assert.equal(counter.calls, before + 1);
  clearActiveListingCache();
});

test('stale listing cache serves the previous result while refreshing', async () => {
  clearActiveListingCache();
  let calls = 0;
  let blockRefresh = false;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const fetchImpl = async () => {
    calls += 1;
    if (blockRefresh) await gate;
    return {
      ok: true,
      status: 200,
      headers: { get: name => name.toLowerCase() === 'date' ? new Date(NOW).toUTCString() : null },
      json: async () => ({ value: [listing()], '@odata.count': 1 }),
    };
  };
  await searchActiveListings({ city: 'Exeter', asset: 'residential', transaction: 'sale' }, { env: ENV, fetchImpl, now: NOW });
  blockRefresh = true;
  let settled = false;
  const pending = searchActiveListings({ city: 'Exeter', asset: 'residential', transaction: 'sale' }, { env: ENV, fetchImpl, now: NOW + ACTIVE_LISTING_CACHE_FRESH_MS + 1 }).then(result => {
    settled = true;
    return result;
  });
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(settled, true);
  const stale = await pending;
  assert.equal(stale.available, true);
  assert.equal(calls, 2);
  release();
  await new Promise(resolve => setImmediate(resolve));
  clearActiveListingCache();
});

test('street number and street name queries use an indexed StreetNumber filter', () => {
  for (const term of ['575 Emily', '637 Dundas', '1995 Buroak']) {
    const filter = activeListingQuery({ q: term }).get('$filter');
    const number = term.split(' ')[0];
    const street = term.split(' ').slice(1).join(' ');
    assert.match(filter, new RegExp("StreetNumber eq '" + number + "'"));
    assert.match(filter, new RegExp("contains\\(StreetName,'" + street + "'\\)"));
    assert.doesNotMatch(filter, /contains\(UnparsedAddress/);
    assert.doesNotMatch(filter, /tolower\(/);
  }
  const mls = activeListingQuery({ q: 'X99999999' }).get('$filter');
  assert.match(mls, /ListingKey eq 'X99999999'/);
  assert.doesNotMatch(mls, /contains\(UnparsedAddress/);
  assert.doesNotMatch(mls, /tolower\(/);
  const left = normalizeListingCacheKey({ city: 'London', q: '12 Synthetic', asset: 'all' });
  const right = normalizeListingCacheKey({ asset: 'all', q: '12 Synthetic', city: 'London' });
  assert.equal(left, right);
});

test('wording audit fixes are present and PRIME copy has no em dash', async () => {
  const files = [
    'app/page.tsx',
    'app/buyers/page.tsx',
    'app/featured-listings/page.tsx',
    'app/listings/page.tsx',
    'app/investing/page.tsx',
    'app/farms/page.tsx',
    'components/ListingsBrowser.tsx',
    'components/CommunityPilot.tsx',
    'components/Chrome.tsx',
    'components/EndorsementsShowcase.tsx',
    'lib/area-faqs.mjs',
    'app/api/listings/route.ts',
    'app/api/sold/route.ts',
    'lib/vow-member-routes.mjs',
  ];
  const sources = Object.fromEntries(await Promise.all(files.map(async file => [file, await fs.readFile(file, 'utf8')])));
  assert.match(sources['components/ListingsBrowser.tsx'], /Showing current PRIME listings\./);
  assert.match(sources['components/ListingsBrowser.tsx'], /Showing current listings from Ontario brokerages\./);
  assert.match(sources['app/featured-listings/page.tsx'], /primeOnly/);
  assert.match(sources['app/listings/page.tsx'], /Showing current listings from Ontario brokerages\./);
  assert.match(sources['components/CommunityPilot.tsx'], /London is PRIME/);
  assert.match(sources['components/CommunityPilot.tsx'], /home market/);
  assert.match(sources['components/CommunityPilot.tsx'], /established neighbourhoods, new builds, commercial corridors, and investment properties/);
  assert.match(sources['components/CommunityPilot.tsx'], /Middlesex County communities/);
  assert.match(sources['app/buyers/page.tsx'], /Find your next home across Southwestern Ontario\./);
  assert.match(sources['app/buyers/page.tsx'], /Search active listings from brokerages across Ontario on the list or map\. Create a free account anytime to compare sold prices, or ask a PRIME specialist to watch your search for you\./);
  assert.doesNotMatch(sources['app/buyers/page.tsx'], /Search homes, then see sold prices with a free account/);
  const london = areaFaqs('London');
  const bend = areaFaqs('Grand Bend');
  assert.match(london[0].a, /It depends on the property type, neighbourhood, price point, and season/);
  assert.match(london[0].a, /Request a PRIME home valuation/);
  assert.doesNotMatch(london[0].a, /^A PRIME specialist can walk through/);
  assert.match(london[1].a, /Ask a PRIME specialist/);
  assert.match(bend[1].a, /Ask a PRIME specialist/);
  assert.match(sources['components/Chrome.tsx'], /Talk with an investment specialist/);
  assert.match(sources['components/Chrome.tsx'], /Talk with a farm specialist/);
  assert.match(sources['app/page.tsx'], /01\. Search homes/);
  assert.match(sources['app/page.tsx'], /02\. Get new listings sent to you/);
  assert.match(sources['app/page.tsx'], /03\. Selling\? Find out what your home is worth/);
  assert.match(sources['app/page.tsx'], /Looking somewhere else\? Ask the PRIME team\./);
  assert.match(sources['app/page.tsx'], /Loading featured PRIME listings\.\.\./);
  assert.doesNotMatch(sources['app/page.tsx'], /Featured homes will appear here when the search returns them/);
  assert.match(sources['components/EndorsementsShowcase.tsx'], /National industry vetting matters for buyers and sellers in Ontario/);
  assert.doesNotMatch(sources['components/EndorsementsShowcase.tsx'], /Each is Co-founder/);
  assert.match(sources['app/api/listings/route.ts'], /public, s-maxage=60, stale-while-revalidate=300/);
  assert.match(sources['lib/vow-member-routes.mjs'], /no-store/);
  for (const file of files) {
    if (file.endsWith('route.ts') || file.endsWith('.mjs')) continue;
    assert.equal(sources[file].includes('\u2014'), false, file);
  }
  for (const item of [...london, ...bend]) {
    assert.equal(item.a.includes('\u2014'), false, item.q);
    assert.equal(/\d/.test(item.a), false, item.q);
  }
});
