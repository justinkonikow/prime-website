import assert from 'node:assert/strict';
import test from 'node:test';
import { CARD_SELECT, DETAIL_SELECT, PROVEN_BASE_SELECT, clearActiveListingCache, clearStrippedSelectFields, getActiveListing, searchActiveListings } from '../lib/active-listings.mjs';
import { extraFilterClauses } from '../lib/listing-filters.mjs';

const NOW = Date.parse('2026-12-26T15:00:00Z');
const GARAGE_ERROR = "The property 'GarageSpaces', used in a query expression, is not defined in type 'Property'.";

function listing(overrides = {}) {
  return {
    ListingKey: 'SYNTHLONDON1',
    ListingId: 'SYNTHLONDON1',
    StandardStatus: 'Active',
    MlsStatus: 'Active',
    TransactionType: 'For Sale',
    PropertyType: 'Residential',
    PropertySubType: 'Detached',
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
    Latitude: 42.98,
    Longitude: -81.25,
    ...overrides,
  };
}

function headers() {
  return { get: () => new Date(NOW).toUTCString() };
}

test('card and detail selects never ask AMPRE for GarageSpaces', () => {
  assert.equal(PROVEN_BASE_SELECT.split(',').length, 23);
  assert.equal(CARD_SELECT.split(',').includes('GarageSpaces'), false);
  assert.equal(DETAIL_SELECT.split(',').includes('GarageSpaces'), false);
  assert.equal(JSON.stringify(extraFilterClauses({ parking: '2', dom: '7', minSqft: '1500', basement: 'finished' })).includes('GarageSpaces'), false);
});

test('a GarageSpaces select rejection is stripped and the listing search succeeds on retry', async () => {
  clearActiveListingCache();
  clearStrippedSelectFields();
  const calls = [];
  const result = await searchActiveListings({ city: 'London', asset: 'residential', transaction: 'sale' }, {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    now: NOW,
    fetchImpl: async url => {
      const decoded = decodeURIComponent(String(url));
      calls.push(decoded);
      if (calls.length === 1) {
        return {
          ok: false,
          status: 400,
          headers: headers(),
          json: async () => ({ error: { code: '1109', message: GARAGE_ERROR } }),
        };
      }
      assert.equal(decoded.includes('GarageSpaces'), false);
      return {
        ok: true,
        status: 200,
        headers: headers(),
        json: async () => ({ value: [listing()], '@odata.count': 1 }),
      };
    },
  });
  assert.equal(result.available, true);
  assert.equal(result.live, true);
  assert.deepEqual(result.listings.map(row => row.id), ['SYNTHLONDON1']);
  assert.ok(calls.length >= 2);

  const cachedCalls = [];
  clearActiveListingCache();
  const again = await searchActiveListings({ city: 'London', q: 'Synthetic', asset: 'all', transaction: 'all' }, {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    now: NOW + 1,
    fetchImpl: async url => {
      cachedCalls.push(decodeURIComponent(String(url)));
      return {
        ok: true,
        status: 200,
        headers: headers(),
        json: async () => ({ value: [listing()], '@odata.count': 1 }),
      };
    },
  });
  assert.equal(again.listings[0].id, 'SYNTHLONDON1');
  assert.equal(cachedCalls.some(url => url.includes('GarageSpaces')), false);
});

test('a GarageSpaces detail rejection is stripped and the listing lookup succeeds on retry', async () => {
  clearStrippedSelectFields();
  const calls = [];
  const result = await getActiveListing('SYNTHLONDON1', {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    now: NOW,
    fetchImpl: async url => {
      const decoded = decodeURIComponent(String(url));
      calls.push(decoded);
      if (decoded.includes('PropertyRooms') || decoded.includes('OpenHouse')) {
        return { ok: true, status: 200, headers: headers(), json: async () => ({ value: [] }) };
      }
      if (calls.filter(item => !item.includes('PropertyRooms') && !item.includes('OpenHouse')).length === 1) {
        return {
          ok: false,
          status: 400,
          headers: headers(),
          json: async () => ({ error: { code: '1109', message: GARAGE_ERROR } }),
        };
      }
      assert.equal(decoded.includes('GarageSpaces'), false);
      return {
        ok: true,
        status: 200,
        headers: headers(),
        json: async () => listing(),
      };
    },
  });
  assert.equal(result.listing && result.listing.id, 'SYNTHLONDON1');
  assert.ok(calls.length >= 2);
});
