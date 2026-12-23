import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import {
  activeListingQuery,
  activeListingRequestUrl,
  fetchListingPhotos,
  listingMediaRequestUrl,
  MEDIA_SELECT_CHAIN,
  MEDIA_SELECT_FALLBACK,
  MEDIA_SELECT_FIELDS,
  MEDIA_SELECT_PROVEN,
  publicPhotoUrls,
  searchActiveListings,
} from '../lib/active-listings.mjs';
import { coverPhoto, isListingPhoto, isTallPortraitPhoto, normalizeListingSearch, resolveListingsCity, sortListingMedia } from '../lib/listing-search.mjs';
import { lookupRedirect } from '../lib/seo-catalog.mjs';

const NOW = Date.parse('2026-12-23T12:00:00Z');
const FILTER_CEILING = 800;
const OR_CEILING = 12;
const AND_CEILING = 16;

function filterFor(input) {
  return activeListingQuery(input).get('$filter');
}

function assertSafeFilter(filter, label) {
  assert.equal(typeof filter, 'string', label);
  assert.ok(filter.length < FILTER_CEILING, label + ' filter length ' + filter.length);
  assert.ok((filter.match(/ or /g) || []).length <= OR_CEILING, label + ' or-clause ceiling');
  assert.ok((filter.match(/ and /g) || []).length <= AND_CEILING, label + ' and-clause ceiling');
  assert.doesNotMatch(filter, /tolower\(/);
  assert.doesNotMatch(filter, /City eq 'Sarnia'.*City eq 'Woodstock'|City eq 'Woodstock'.*City eq 'Sarnia'/);
  assert.ok((filter.match(/City eq '/g) || []).length <= 4, label + ' city clause ceiling');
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
    PostalCode: 'N5X 1A1',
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

test('buyer place searches normalize and stay on an explicit municipality filter', () => {
  assert.equal(normalizeListingSearch('london ontario').query, 'london');
  assert.equal(normalizeListingSearch('London, ON').query, 'London');
  assert.equal(normalizeListingSearch('London, Ontario, Canada').query, 'London');
  const cases = [
    ['london ontario', /City eq 'London'/],
    ['London, ON', /City eq 'London'/],
    ['London, Ontario, Canada', /City eq 'London'/],
    ['Byron', /CityRegion eq 'Byron'/],
    ['Grand Bend', /CityRegion eq 'Grand Bend'/],
    ['N5X', /contains\(PostalCode,'N5X'\)/],
  ];
  for (const [term, pattern] of cases) {
    const filter = filterFor({ q: term });
    assert.match(filter, pattern, term);
    assertSafeFilter(filter, term);
    assert.doesNotMatch(filter, /City eq 'Toronto'|City eq 'Brampton'/);
  }
});

test('default listings browse stays on London and All Ontario stays unscoped', async () => {
  const browse = filterFor({});
  assert.match(browse, /\(City eq 'London' or startswith\(City,'London '\)\)/);
  assertSafeFilter(browse, 'default');
  const wider = filterFor({ city: 'All Ontario' });
  assert.doesNotMatch(wider, /City eq 'London'/);
  assertSafeFilter(wider, 'all ontario');
  const page = await fs.readFile('app/listings/page.tsx', 'utf8');
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  assert.match(page, /browseCity/);
  assert.match(browser, /All Ontario/);
  assert.match(browser, /onSubmit=\{submitSearch\}/);
  assert.match(browser, /Clear filters/);
  assert.match(browser, /No active listings matched '/);
  assert.equal(lookupRedirect('/buy'), '/buyers/');
  assert.equal(lookupRedirect('/sell'), '/sellers/');
  assert.equal(lookupRedirect('/areas'), '/communities/');
  assert.equal(lookupRedirect('/contact'), '/contact-us/');
});

test('every generated listing and media filter stays under the AMPRE safety ceiling', () => {
  const inputs = [
    {},
    { city: 'London' },
    { city: 'All Ontario' },
    { q: 'london ontario' },
    { q: 'London, ON' },
    { q: 'London, Ontario, Canada' },
    { q: 'Byron' },
    { q: 'Grand Bend' },
    { q: 'N5X' },
    { q: '12 Synthetic Street, London' },
    { city: 'London', minPrice: '400000', maxPrice: '900000', beds: '3', baths: '2' },
    { primeOnly: true },
  ];
  for (const input of inputs) assertSafeFilter(filterFor(input), JSON.stringify(input));
  const media = listingMediaRequestUrl('SYNTHLONDON1');
  const decoded = decodeURIComponent(media);
  assert.match(decoded, /\$filter=ListingKey eq 'SYNTHLONDON1' and StandardStatus eq 'Active' and InternetEntireListingDisplayYN eq true/);
  assert.match(decoded, /\$expand=Media\(\$select=/);
  assert.doesNotMatch(decoded, /\$expand=Media\([^)]*\$filter=/);
  assert.match(decoded, /MediaURL/);
  assert.match(decoded, /ImageWidth/);
  assert.match(decoded, /ImageHeight/);
  assert.match(decoded, /PreferredPhotoYN/);
  assert.ok(MEDIA_SELECT_FIELDS.includes('MediaCategory'));
  assert.ok(MEDIA_SELECT_PROVEN.includes('MediaCategory'));
  assert.ok(MEDIA_SELECT_PROVEN.includes('ShortDescription'));
  assert.ok(MEDIA_SELECT_PROVEN.includes('ImageSizeDescription'));
  assert.equal(MEDIA_SELECT_FALLBACK, 'MediaURL,Order');
  assert.deepEqual(MEDIA_SELECT_CHAIN.at(-1), 'MediaURL,Order');
  const mediaFilter = new URL(media).searchParams.get('$filter') || '';
  assert.ok(mediaFilter.length < FILTER_CEILING);
  assert.doesNotMatch(activeListingRequestUrl({ media: true }), /\$filter=MediaCategory/);
});

test('mocked buyer searches never widen a London query to Toronto or Brampton', async () => {
  const rows = [
    listing(),
    listing({ ListingKey: 'SYNTHTOR1', City: 'Toronto', CityRegion: 'Toronto C08', UnparsedAddress: '8 Synthetic Avenue', PostalCode: 'M5V 1A1' }),
    listing({ ListingKey: 'SYNTHBRA1', City: 'Brampton', CityRegion: 'Brampton', UnparsedAddress: '4 Synthetic Road', PostalCode: 'L6T 1A1' }),
  ];
  for (const q of ['london ontario', 'London, ON', 'London, Ontario, Canada', 'N5X']) {
    const result = await searchActiveListings({ q, asset: 'all', transaction: 'all' }, {
      env: { AMPRE_IDX_TOKEN: 'fixture-token' },
      now: NOW,
      fetchImpl: feed(rows),
    });
    assert.deepEqual(result.listings.map(row => row.id), ['SYNTHLONDON1'], q);
  }
  const empty = await searchActiveListings({ q: 'london ontario', asset: 'all', transaction: 'all' }, {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    now: NOW,
    fetchImpl: feed(rows.slice(1)),
  });
  assert.equal(empty.listings.length, 0);
  assert.equal(empty.live, false);
});

test('cover photos drop documents, legal scans, and prefer landscape house photos', () => {
  const house = {
    MediaURL: 'https://cdn.example/house.jpg',
    Order: 2,
    MediaCategory: 'Photo',
    PreferredPhotoYN: false,
    ImageWidth: 1600,
    ImageHeight: 1066,
    ImageSizeDescription: 'Largest',
  };
  const preferred = {
    MediaURL: 'https://cdn.example/hero.jpg',
    Order: 8,
    MediaCategory: 'Photo',
    PreferredPhotoYN: true,
    ImageWidth: 1800,
    ImageHeight: 1200,
    ImageSizeDescription: 'Large',
  };
  const scan = {
    MediaURL: 'https://cdn.example/scan.jpg',
    Order: 0,
    MediaCategory: 'Photo',
    PreferredPhotoYN: true,
    ShortDescription: '',
    ImageWidth: 850,
    ImageHeight: 1100,
  };
  const document = { MediaURL: 'https://cdn.example/file.jpg', Order: 1, MediaCategory: 'Document' };
  const schedule = { MediaURL: 'https://cdn.example/page.jpg', Order: 1, MediaCategory: 'Photo', ShortDescription: 'Schedule B deposit clause' };
  const pdf = { MediaURL: 'https://cdn.example/brochure.pdf', Order: 0, MediaCategory: 'Photo' };
  const floor = { MediaURL: 'https://cdn.example/plan.jpg', Order: 3, LongDescription: 'Floor plan' };
  assert.equal(isListingPhoto(document), false);
  assert.equal(isListingPhoto(schedule), false);
  assert.equal(isListingPhoto(pdf), false);
  assert.equal(isListingPhoto(floor), false);
  assert.equal(isTallPortraitPhoto(scan), true);
  assert.equal(coverPhoto([scan, document, schedule, pdf, house, preferred]).MediaURL, preferred.MediaURL);
  assert.equal(coverPhoto([scan, house]).MediaURL, house.MediaURL);
  assert.equal(coverPhoto([scan]).MediaURL, scan.MediaURL);
  const sized = sortListingMedia([
    { MediaURL: 'https://cdn.example/small.jpg', Order: 1, ImageSizeDescription: 'Thumbnail', ImageWidth: 320, ImageHeight: 240 },
    { MediaURL: 'https://cdn.example/large.jpg', Order: 1, ImageSizeDescription: 'Largest', ImageWidth: 1600, ImageHeight: 1066 },
    house,
  ]);
  assert.equal(sized[0].MediaURL, 'https://cdn.example/large.jpg');
  assert.deepEqual(publicPhotoUrls([scan, house, preferred]).slice(0, 2), [
    'https://cdn.example/hero.jpg',
    'https://cdn.example/house.jpg',
  ]);
  assert.equal(isListingPhoto({ MediaURL: 'https://cdn.example/front.jpg', MediaType: 'image/jpeg', MediaCategory: 'Photo' }), true);
  assert.equal(isListingPhoto({ MediaURL: 'https://cdn.example/front.jpg', MediaType: 'jpeg', MediaCategory: 'Photo' }), true);
});

test('media lookup keeps the Property filter unchanged and falls back only after a rejected select', async () => {
  const calls = [];
  const photos = await fetchListingPhotos('SYNTHLONDON1', {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    fetchImpl: async url => {
      calls.push(String(url));
      const decoded = decodeURIComponent(String(url));
      assert.match(decoded, /ListingKey eq 'SYNTHLONDON1'|Property\('SYNTHLONDON1'\)/);
      assert.doesNotMatch(decoded, /\$expand=Media\([^)]*\$filter=/);
      if (decoded.includes('ImageWidth')) {
        return { ok: false, status: 400, json: async () => ({ error: { code: '400', message: 'select rejected' } }) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          value: [{
            ListingKey: 'SYNTHLONDON1',
            Media: [
              { MediaURL: 'https://cdn.example/scan.jpg', Order: 0, MediaCategory: 'Photo', ShortDescription: 'Schedule B deposit clause' },
              { MediaURL: 'https://cdn.example/house.jpg', Order: 1, MediaCategory: 'Photo', ImageSizeDescription: 'Largest' },
            ],
          }],
        }),
      };
    },
  });
  assert.deepEqual(photos, ['https://cdn.example/house.jpg']);
  assert.ok(calls.some(url => decodeURIComponent(url).includes('ImageWidth')));
  assert.ok(calls.some(url => decodeURIComponent(url).includes(MEDIA_SELECT_PROVEN)));
});

test('place searches clear the default London city and stay under the AMPRE ceiling', () => {
  const cases = [
    ['st thomas', /City eq 'St\. Thomas'/],
    ['St. Thomas', /City eq 'St\. Thomas'/],
    ['Saint Thomas', /City eq 'St\. Thomas'/],
    ['st thomas ontario', /City eq 'St\. Thomas'/],
    ['Bayfield', /City eq 'Bluewater'|contains\(UnparsedAddress,'Bayfield'\)/],
    ['Grand Bend', /CityRegion eq 'Grand Bend'|City eq 'Lambton Shores'/],
    ['Port Stanley', /City eq 'Central Elgin'|contains\(UnparsedAddress,'Port Stanley'\)/],
    ['Strathroy', /City eq 'Strathroy'/],
    ['Woodstock', /City eq 'Woodstock'/],
    ['Sarnia', /City eq 'Sarnia'/],
    ['Stratford', /City eq 'Stratford'/],
    ['St. Marys', /City eq 'St\. Marys'/],
    ['st. mary\'s', /City eq 'St\. Marys'/],
    ['st catharines', /City eq 'St\. Catharines'/],
    ['london ontario', /City eq 'London'/],
  ];
  for (const [term, pattern] of cases) {
    const city = resolveListingsCity({ q: term, city: 'London' });
    if (term !== 'london ontario') assert.notEqual(city, 'London', term);
    else assert.equal(city, 'London');
    const filter = filterFor({ q: term, city: 'London', asset: 'residential', transaction: 'sale', minPrice: '400000', beds: '2' });
    assert.match(filter, pattern, term);
    assertSafeFilter(filter, term);
    if (term !== 'london ontario') assert.doesNotMatch(filter, /City eq 'London'/);
  }
});
