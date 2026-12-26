import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { activeListingQuery, getActiveResidentialListing, searchActiveListings, searchActiveResidential } from '../lib/active-listings.mjs';

const NOW = Date.parse('2026-12-18T15:00:00Z');

function filterFor(input) {
  return activeListingQuery(input).get('$filter');
}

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

function feed(rows) {
  return async () => ({
    ok: true,
    status: 200,
    headers: { get: name => name.toLowerCase() === 'date' ? new Date(NOW).toUTCString() : null },
    json: async () => ({ value: rows, '@odata.count': rows.length }),
  });
}

test('an all-asset PRIME query drops property and transaction limits and keeps the office clause', () => {
  const previous = process.env.PRIME_OFFICE_KEY;
  delete process.env.PRIME_OFFICE_KEY;
  try {
    const filter = filterFor({ primeOnly: true, asset: 'all', transaction: 'all' });
    assert.doesNotMatch(filter, /PropertyType/);
    assert.doesNotMatch(filter, /PropertySubType/);
    assert.doesNotMatch(filter, /TransactionType/);
    assert.match(filter, /StandardStatus eq 'Active'/);
    assert.match(filter, /InternetEntireListingDisplayYN eq true/);
    assert.match(filter, /contains\(ListOfficeName,'PRIME REAL ESTATE'\)/);
    assert.doesNotMatch(filter, /tolower\(/);
    const select = activeListingQuery({ asset: 'all', transaction: 'all' }).get('$select').split(',');
    for (const field of ['PropertyType', 'PropertySubType', 'TransactionType']) assert.equal(select.includes(field), true, field);
  } finally {
    if (previous == null) delete process.env.PRIME_OFFICE_KEY;
    else process.env.PRIME_OFFICE_KEY = previous;
  }
});

test('explicit commercial and lease filters stay narrow and never use tolower', () => {
  const commercial = filterFor({ asset: 'commercial', transaction: 'sale' });
  assert.match(commercial, /PropertyType eq 'Commercial'/);
  assert.match(commercial, /TransactionType eq 'For Sale'/);
  assert.doesNotMatch(commercial, /tolower\(/);

  const lease = filterFor({ asset: 'all', transaction: 'lease' });
  assert.doesNotMatch(lease, /PropertyType/);
  assert.match(lease, /TransactionType eq 'For Lease'/);
  assert.match(lease, /TransactionType eq 'For Sale or Lease'/);
  assert.doesNotMatch(lease, /tolower\(/);

  const farm = filterFor({ asset: 'farm', transaction: 'all' });
  assert.match(farm, /PropertyType eq 'Farm'/);
  assert.doesNotMatch(farm, /TransactionType/);
  assert.doesNotMatch(farm, /tolower\(/);

  const residential = filterFor({});
  assert.match(residential, /PropertyType eq 'Residential'/);
  assert.match(residential, /TransactionType eq 'For Sale'/);
  assert.doesNotMatch(residential, /tolower\(/);
});

test('a direct address or MLS search keeps commercial, farm, and lease fixture rows', async () => {
  const rows = [
    listing({ ListingKey: 'COMMKEY1', PropertyType: 'Commercial', PropertySubType: 'Retail', UnparsedAddress: '637 Fixture Street', StreetNumber: '637', StreetName: 'Fixture' }),
    listing({ ListingKey: 'FARMKEY1', PropertyType: 'Farm', PropertySubType: 'Farm', UnparsedAddress: '637 Fixture Street', StreetNumber: '637', StreetName: 'Fixture' }),
    listing({ ListingKey: 'LEASEKEY1', PropertyType: 'Residential', TransactionType: 'For Lease', UnparsedAddress: '110 Fixture Street', StreetNumber: '110', StreetName: 'Fixture', ListPrice: 1800 }),
    listing({ ListingKey: 'X14217252', ListingId: 'X14217252', PropertyType: 'Commercial', UnparsedAddress: '9 Fixture Lane', StreetNumber: '9', StreetName: 'Fixture' }),
  ];
  const options = { env: { AMPRE_IDX_TOKEN: 'fixture-token' }, fetchImpl: feed(rows), now: NOW };
  const address = await searchActiveListings({ q: '637 Fixture', asset: 'all', transaction: 'all' }, options);
  assert.deepEqual(address.listings.map(row => row.id).sort(), ['COMMKEY1', 'FARMKEY1']);
  assert.equal(address.listings.every(row => row.listOfficeName === 'Example Brokerage'), true);

  const lease = await searchActiveListings({ q: '110 Fixture', asset: 'all', transaction: 'all' }, options);
  assert.deepEqual(lease.listings.map(row => row.id), ['LEASEKEY1']);
  assert.equal(lease.listings[0].transactionType, 'For Lease');

  const mls = await searchActiveListings({ q: 'X14217252', asset: 'all', transaction: 'all' }, options);
  assert.deepEqual(mls.listings.map(row => row.id), ['X14217252']);

  const residentialOnly = await searchActiveResidential({ q: '637 Fixture' }, options);
  assert.equal(residentialOnly.listings.length, 0);

  const commercial = await searchActiveListings({ q: '637 Fixture', asset: 'commercial', transaction: 'sale' }, options);
  assert.deepEqual(commercial.listings.map(row => row.id), ['COMMKEY1']);

  const detail = await getActiveResidentialListing('LEASEKEY1', {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: { get: name => name.toLowerCase() === 'date' ? new Date(NOW).toUTCString() : null },
      json: async () => rows.find(row => row.ListingKey === 'LEASEKEY1'),
    }),
    now: NOW,
  });
  assert.equal(detail.listing && detail.listing.id, 'LEASEKEY1');
  assert.equal(detail.listing && detail.listing.transactionType, 'For Lease');
});

test('listings search broadens only when the query has no explicit asset or transaction', async () => {
  const page = await fs.readFile('app/listings/page.tsx', 'utf8');
  const api = await fs.readFile('app/api/listings/route.ts', 'utf8');
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  assert.match(page, /chosen\(initial\.asset\) \|\| \(q \? 'all' : 'residential'\)/);
  assert.match(page, /chosen\(initial\.transaction\) \|\| \(q \? 'all' : 'sale'\)/);
  assert.match(api, /query\.q && !query\.asset && !query\.transaction/);
  assert.match(api, /query\.asset = 'all'/);
  assert.match(api, /query\.transaction = 'all'/);
  assert.match(browser, /name="asset"/);
  assert.match(browser, /name="transaction"/);
  assert.match(browser, /\/mo/);
  assert.match(browser, /For Lease/);
  assert.match(browser, /listingCardAttribution/);
  assert.doesNotMatch(browser, /Listing brokerage:/);
  assert.match(home, /asset: 'all', transaction: 'all'/);
  assert.doesNotMatch(page + api + browser, /tolower\(/);
  assert.doesNotMatch(page + browser, /\u2014|\u2013/);
});
