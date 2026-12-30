import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { activeListingQuery, publicActiveListing, searchActiveListings } from '../lib/active-listings.mjs';
import { mapPins } from '../lib/map-search.mjs';
import { formatPricePill, resolveListingCoordinates, validOntarioCoordinate } from '../lib/ontario-coordinates.mjs';
import { preflightSearch } from '../lib/preflight-fixtures.mjs';

const NOW = Date.parse('2026-12-23T12:00:00Z');

function listing(overrides = {}) {
  return {
    ListingKey: 'SYNTHNULL1',
    ListingId: 'SYNTHNULL1',
    StandardStatus: 'Active',
    MlsStatus: 'Active',
    TransactionType: 'For Sale',
    PropertyType: 'Residential',
    InternetEntireListingDisplayYN: true,
    InternetAddressDisplayYN: true,
    ListOfficeName: 'Synthetic North Fixture Brokerage',
    ListPrice: 649000,
    UnparsedAddress: '12 Synthetic Byron Street',
    City: 'London',
    CityRegion: 'Byron',
    PostalCode: 'N6K 2B2',
    Latitude: null,
    Longitude: null,
    ModificationTimestamp: new Date(NOW).toISOString(),
    ...overrides,
  };
}

test('null AMPRE coordinates still resolve to spread Ontario map points', () => {
  assert.equal(validOntarioCoordinate(null, null), false);
  assert.equal(validOntarioCoordinate(0, 0), false);
  assert.equal(validOntarioCoordinate(42.98, -81.25), true);
  const first = publicActiveListing(listing());
  const second = publicActiveListing(listing({ ListingKey: 'SYNTHNULL2', ListingId: 'SYNTHNULL2', UnparsedAddress: '18 Synthetic Byron Street' }));
  assert.equal(validOntarioCoordinate(first.lat, first.lng), true);
  assert.equal(validOntarioCoordinate(second.lat, second.lng), true);
  assert.notEqual(first.lat + ',' + first.lng, second.lat + ',' + second.lng);
  const kept = resolveListingCoordinates({ Latitude: 42.9849, Longitude: -81.2453, ListingKey: 'KEEP1', City: 'London' });
  assert.equal(kept.resolved, false);
  assert.equal(kept.lat, 42.9849);
  const pins = mapPins([first, second]);
  assert.equal(pins.length, 2);
  assert.equal(formatPricePill(649000), '$649K');
  assert.equal(formatPricePill(1200000), '$1.2M');
});

test('Search this area keeps null-coordinate listings inside the resolved viewport', async () => {
  const rows = [
    listing(),
    listing({
      ListingKey: 'SYNTHNULL2',
      ListingId: 'SYNTHNULL2',
      UnparsedAddress: '18 Synthetic Byron Street',
      PostalCode: 'N6K 3C3',
    }),
    listing({
      ListingKey: 'SYNTHOUT1',
      ListingId: 'SYNTHOUT1',
      City: 'Sarnia',
      CityRegion: 'Sarnia',
      PostalCode: 'N7T 1A1',
      UnparsedAddress: '7 Synthetic Sarnia Street',
      Latitude: null,
      Longitude: null,
    }),
  ];
  const query = activeListingQuery({
    city: 'All Ontario',
    asset: 'residential',
    transaction: 'sale',
    north: '43.08',
    south: '42.88',
    east: '-81.15',
    west: '-81.40',
  });
  assert.doesNotMatch(query.get('$filter') || '', /Latitude ge /);
  const result = await searchActiveListings(
    {
      city: 'All Ontario',
      asset: 'residential',
      transaction: 'sale',
      north: '43.08',
      south: '42.88',
      east: '-81.15',
      west: '-81.40',
    },
    {
      env: { AMPRE_IDX_TOKEN: 'synthetic-token' },
      now: NOW,
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        headers: { get: name => name.toLowerCase() === 'date' ? new Date(NOW).toUTCString() : null },
        json: async () => ({ value: rows, '@odata.count': rows.length }),
      }),
    },
  );
  assert.equal(result.available, true);
  assert.deepEqual(result.listings.map(row => row.id).sort(), ['SYNTHNULL1', 'SYNTHNULL2']);
  assert.ok(result.listings.every(row => validOntarioCoordinate(row.lat, row.lng)));
  const fixture = preflightSearch({
    city: 'London',
    asset: 'residential',
    transaction: 'sale',
    north: '43.08',
    south: '42.88',
    east: '-81.15',
    west: '-81.40',
  });
  assert.ok(fixture.listings.length >= 2);
  assert.ok(fixture.listings.every(row => validOntarioCoordinate(row.lat, row.lng)));
  const spread = new Set(fixture.listings.map(row => row.lat + ',' + row.lng));
  assert.equal(spread.size, fixture.listings.length);
});

test('map search UI keeps compact attribution, price pills, and split desktop layout', async () => {
  const canvas = await fs.readFile('components/MapCanvas.tsx', 'utf8');
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  const layout = await fs.readFile('app/layout.tsx', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');
  assert.match(layout, /maplibre-gl\/dist\/maplibre-gl\.css/);
  assert.match(canvas, /AttributionControl\(\{ compact: true \}\)/);
  assert.match(canvas, /attributionControl: false/);
  assert.match(canvas, /map-price-pill/);
  assert.match(browser, /map-preview-close/);
  assert.match(css, /overflow: hidden/);
  assert.match(css, /minmax\(0, 55%\)/);
  assert.match(css, /minmax\(0, 45%\)/);
  assert.match(preflight, /map-price-pill/);
  assert.match(preflight, /maplibregl-ctrl-attrib/);
});
