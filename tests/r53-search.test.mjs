import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { activeListingQuery, publicPhotoUrls, searchActiveListings } from '../lib/active-listings.mjs';
import { rowMatchesQuery } from '../lib/community-search.mjs';
import { normalizeListingSearch, sortListingMedia } from '../lib/listing-search.mjs';

const NOW = Date.parse('2026-12-22T15:00:00Z');

function filterFor(input) {
  return activeListingQuery(input).get('$filter');
}

function listing(overrides = {}) {
  return {
    ListingKey: 'SYNTHLONDON1',
    ListingId: 'SYNTHLONDON1',
    StandardStatus: 'Active',
    MlsStatus: 'Active',
    TransactionType: 'For Sale',
    PropertyType: 'Residential',
    InternetEntireListingDisplayYN: true,
    InternetAddressDisplayYN: true,
    ListOfficeName: 'Synthetic Brokerage',
    ListAgentFullName: 'Synthetic Agent',
    ListPrice: 500000,
    UnparsedAddress: '12 Synthetic Street',
    StreetNumber: '12',
    StreetName: 'Synthetic',
    City: 'London',
    CityRegion: 'London',
    PostalCode: 'N6A 1A1',
    BedroomsTotal: 3,
    BathroomsTotalInteger: 2,
    ModificationTimestamp: new Date(NOW).toISOString(),
    ...overrides,
  };
}

function feed(rows) {
  return async () => ({
    ok: true,
    status: 200,
    headers: { get: name => name.toLowerCase() === 'date' ? new Date(NOW).toUTCString() : null },
    json: async () => ({ value: rows, '@odata.count': rows.length }),
  });
}

test('place suffixes are stripped before a listing search is built', () => {
  assert.equal(normalizeListingSearch('london ontario').query, 'london');
  assert.equal(normalizeListingSearch('London, ON').query, 'London');
  assert.equal(normalizeListingSearch('London, Ontario, Canada').query, 'London');
  assert.equal(normalizeListingSearch('st thomas on').query, 'st thomas');
  assert.equal(normalizeListingSearch('grand bend ontario').query, 'grand bend');
  assert.equal(normalizeListingSearch('St. Thomas, Ontario').query, 'St. Thomas');
  assert.equal(normalizeListingSearch('Grand Bend ON').query, 'Grand Bend');
});

test('normalized city searches build an explicit municipality filter and never stay unfiltered', () => {
  const cases = [
    ['london ontario', /City eq 'London'/],
    ['London, ON', /City eq 'London'/],
    ['London, Ontario, Canada', /City eq 'London'/],
    ['st thomas on', /City eq 'St\. Thomas'/],
    ['grand bend ontario', /CityRegion eq 'Grand Bend'/],
    ['byron', /CityRegion eq 'Byron'/],
  ];
  const bare = filterFor({});
  for (const [term, pattern] of cases) {
    const filter = filterFor({ q: term });
    assert.match(filter, pattern, term);
    assert.notEqual(filter, bare, term);
    assert.doesNotMatch(filter, /contains\(City,'london ontario'\)/);
    assert.doesNotMatch(filter, /tolower\(/);
  }
  const london = filterFor({ q: 'london ontario' });
  assert.doesNotMatch(london, /City eq 'Toronto'/);
  assert.doesNotMatch(london, /contains\(UnparsedAddress,'ontario'\)/);
});

test('postal codes and street addresses stay filtered searches', () => {
  const postal = filterFor({ q: 'N6G 1A1' });
  assert.match(postal, /contains\(PostalCode,'N6G 1A1'\)/);
  assert.match(postal, /contains\(PostalCode,'N6G1A1'\)/);
  assert.notEqual(postal, filterFor({}));
  const street = filterFor({ q: '12 Synthetic Street' });
  assert.match(street, /StreetNumber eq '12'/);
  assert.match(street, /contains\(StreetName,'Synthetic'\)/);
  assert.doesNotMatch(street, /tolower\(/);
});

test('default browse uses the proven London city filter and an explicit Toronto search stays Toronto', () => {
  const browse = filterFor({});
  assert.match(browse, /\(City eq 'London' or startswith\(City,'London '\)\)/);
  assert.doesNotMatch(browse, /City eq 'Sarnia'|City eq 'Woodstock'|City eq 'Toronto'|CityRegion eq/);
  assert.ok(browse.length < 800, 'default filter stays a single city clause');
  const toronto = filterFor({ q: 'Toronto' });
  assert.match(toronto, /City eq 'Toronto'/);
  assert.match(toronto, /startswith\(City,'Toronto '\)/);
  assert.doesNotMatch(toronto, /City eq 'London'/);
  assert.doesNotMatch(toronto, /CityRegion eq/);
  const wider = filterFor({ city: 'All Ontario' });
  assert.doesNotMatch(wider, /City eq 'London'/);
  assert.doesNotMatch(wider, /City eq 'Toronto'/);
});

test('client matching keeps London rows for london ontario and drops Toronto rows', () => {
  const london = listing();
  const toronto = listing({ ListingKey: 'SYNTHTOR1', City: 'Toronto', CityRegion: 'Toronto C08', UnparsedAddress: '8 Synthetic Avenue' });
  assert.equal(rowMatchesQuery(london, 'london ontario'), true);
  assert.equal(rowMatchesQuery(london, 'London, ON'), true);
  assert.equal(rowMatchesQuery(toronto, 'london ontario'), false);
  assert.equal(rowMatchesQuery(toronto, 'Toronto'), true);
});

test('a mocked london ontario search returns only the matching synthetic row', async () => {
  const rows = [
    listing(),
    listing({ ListingKey: 'SYNTHTOR1', City: 'Toronto', CityRegion: 'Toronto C08', UnparsedAddress: '8 Synthetic Avenue', StreetNumber: '8', StreetName: 'Synthetic Avenue' }),
    listing({ ListingKey: 'SYNTHBRA1', City: 'Brampton', CityRegion: 'Brampton', UnparsedAddress: '4 Synthetic Road', StreetNumber: '4', StreetName: 'Synthetic Road' }),
  ];
  const calls = [];
  const result = await searchActiveListings({ q: 'london ontario', asset: 'all', transaction: 'all' }, {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    now: NOW,
    fetchImpl: async url => {
      calls.push(String(url));
      return feed(rows)();
    },
  });
  assert.equal(calls.length, 1);
  assert.match(decodeURIComponent(calls[0]), /City eq 'London'/);
  assert.deepEqual(result.listings.map(row => row.id), ['SYNTHLONDON1']);
  assert.equal(result.live, true);
  const empty = await searchActiveListings({ q: 'london ontario', asset: 'all', transaction: 'all' }, {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    now: NOW,
    fetchImpl: feed([rows[1], rows[2]]),
  });
  assert.equal(empty.listings.length, 0);
  assert.equal(empty.live, false);
});

test('default mocked browse drops out of region rows and Toronto search keeps Toronto', async () => {
  const rows = [
    listing(),
    listing({ ListingKey: 'SYNTHTOR1', City: 'Toronto', CityRegion: 'Toronto C08', UnparsedAddress: '8 Synthetic Avenue' }),
  ];
  const browse = await searchActiveListings({ asset: 'residential', transaction: 'sale' }, {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    now: NOW,
    fetchImpl: feed(rows),
  });
  assert.deepEqual(browse.listings.map(row => row.id), ['SYNTHLONDON1']);
  const toronto = await searchActiveListings({ q: 'Toronto', asset: 'all', transaction: 'all' }, {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    now: NOW,
    fetchImpl: feed(rows),
  });
  assert.deepEqual(toronto.listings.map(row => row.id), ['SYNTHTOR1']);
});

test('primary listing photos prefer PreferredPhotoYN then the lowest Order', () => {
  const media = [
    { MediaURL: 'https://cdn.example/interior.jpg', Order: 2, PreferredPhotoYN: false },
    { MediaURL: 'https://cdn.example/hero.jpg', Order: 8, PreferredPhotoYN: true },
    { MediaURL: 'https://cdn.example/side.jpg', Order: 1, PreferredPhotoYN: false },
    { MediaURL: 'https://cdn.example/brochure.pdf', Order: 0, PreferredPhotoYN: false },
  ];
  assert.equal(sortListingMedia(media)[0].MediaURL, 'https://cdn.example/hero.jpg');
  assert.deepEqual(publicPhotoUrls(media), [
    'https://cdn.example/hero.jpg',
    'https://cdn.example/side.jpg',
    'https://cdn.example/interior.jpg',
  ]);
  assert.deepEqual(publicPhotoUrls([
    { MediaURL: 'https://cdn.example/first.jpg' },
    { MediaURL: 'https://cdn.example/second.jpg' },
  ]), ['https://cdn.example/first.jpg', 'https://cdn.example/second.jpg']);
});

test('listings search UI keeps the query visible and drops the filler sentence', async () => {
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  assert.match(browser, /No active listings matched '/);
  assert.match(browser, /Clear filters/);
  assert.match(browser, /Ask PRIME to watch this search/);
  assert.match(browser, /Search: "/);
  assert.match(browser, /All Ontario/);
  assert.match(browser, /onSubmit=\{submitSearch\}/);
  assert.doesNotMatch(browser, /This page shows active listings for the asset type and sale or lease choice you selected\./);
  assert.match(browser, /Create a free account to see recently sold prices\./);
  assert.match(css, /\.listings-search-row \{ display: grid; grid-template-columns: minmax\(0, 1fr\) auto;/);
  assert.match(css, /grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
  assert.match(css, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.results-tools label \{ display: inline-flex; flex-direction: row; align-items: center; gap: 8px;/);
  assert.match(css, /\.listings-search-row \.btn--primary/);
  assert.match(await fs.readFile('app/listings/page.tsx', 'utf8'), /browseCity/);
  assert.doesNotMatch(browser, /\u2014|\u2013/);
});
