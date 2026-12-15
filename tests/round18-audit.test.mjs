import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createAmpreSoldFeed, searchMemberSold } from '../lib/sold-search.mjs';
import { loginMember } from '../lib/member-session.mjs';
import { geocodeAddress, geocoderAllowed } from '../lib/geocode.mjs';
import { activeMapStyle, clusterPins, listingsInView, mapPins, mapStyleAllowed } from '../lib/map-search.mjs';
import { loadLocalIndex, indexFromPoints, lookupLocal, pointFromFeature, pointFromOpl } from '../lib/local-geocode.mjs';
import { readTileRange, tileArchivePath } from '../lib/map-tiles.mjs';
import { createBoardState, fillMissingCoordinates, geocodeStoredRecords, ingest } from '../lib/board-layer.mjs';

const NOW = Date.parse('2026-12-15T12:00:00Z');
const PASSWORD = 'Local-preview-1';

function session() {
  return loginMember({
    email: 'alex@primebrokerage.ca',
    password: PASSWORD,
    env: { MEMBER_DEMO_PASSWORD: PASSWORD, SOLD_SEARCH_SOURCE: 'fixture' },
    now: NOW,
  }).payload;
}

test('sold search uses the response stamp and refuses data older than 24 hours', async () => {
  const source = await fs.readFile('lib/sold-search.mjs', 'utf8');
  assert.match(source, /cache: 'no-store'/);
  assert.doesNotMatch(source, /refreshedAt === undefined \? now/);
  let reads = 0;
  const stale = createAmpreSoldFeed({
    env: { TREB_VOW_TOKEN: 'synthetic-token', VOW_MEMBER_DISPLAY_APPROVED: '1' },
    fetchImpl: async () => ({
      ok: true,
      headers: { get: () => new Date(NOW - 25 * 60 * 60 * 1000).toUTCString() },
      json: async () => { reads += 1; return { value: [] }; },
    }),
  });
  await assert.rejects(
    () => stale({ city: 'London', filters: {}, top: 10, skip: 0, includeCount: false, now: NOW }),
    error => error.status === 503,
  );
  const missing = createAmpreSoldFeed({
    env: { TREB_VOW_TOKEN: 'synthetic-token', VOW_MEMBER_DISPLAY_APPROVED: '1' },
    fetchImpl: async () => ({
      ok: true,
      headers: { get: () => '' },
      json: async () => { reads += 1; return { value: [] }; },
    }),
  });
  await assert.rejects(
    () => missing({ city: 'London', filters: {}, top: 10, skip: 0, includeCount: false, now: NOW }),
    error => error.status === 503,
  );
  assert.equal(reads, 0);
  await assert.rejects(
    () => searchMemberSold(
      { city: 'London' },
      { session: session(), now: NOW, today: '2026-12-15', fetchPage: async () => ({ value: [], count: 0, fetchedAt: NOW - 25 * 60 * 60 * 1000 }) },
    ),
    error => error.status === 503,
  );
  const fresh = await searchMemberSold(
    { city: 'London', preset: '30' },
    { session: session(), now: NOW, today: '2026-12-15', fetchPage: async page => ({ value: [], count: 0, fetchedAt: page.now }) },
  );
  assert.equal(fresh.refreshedAt, NOW);
  assert.equal(JSON.stringify(fresh).includes('synthetic-token'), false);
});

test('geocoding stays on an allowed host and coordinates stay with one board', async () => {
  assert.equal(geocoderAllowed('https://nominatim.openstreetmap.org'), false);
  assert.equal(geocoderAllowed('https://maps.googleapis.com/maps'), false);
  assert.equal(mapStyleAllowed('https://maps.google.com/vt'), false);
  assert.equal(mapStyleAllowed('http://tiles.example/style'), false);
  assert.equal(mapStyleAllowed('https://tiles.openfreemap.org/styles/liberty'), false);
  assert.equal(activeMapStyle({}).sources.protomaps.url, 'pmtiles:///api/map/tiles/');
  assert.equal(activeMapStyle({ MAP_ORIGIN: 'https://prototype.primebrokerage.ca' }).sources.protomaps.url, 'pmtiles://https://prototype.primebrokerage.ca/api/map/tiles/');
  let localCalls = 0;
  const localIndex = indexFromPoints([
    pointFromOpl('n1 v1 dV x-81.24970 y42.98420 Taddr:housenumber=1,addr:street=Synthetic Example Street,addr:city=London'),
    pointFromOpl('n2 v1 dV x-79.00000 y43.00000 Taddr:housenumber=9,addr:street=Outside Road,addr:city=Toronto'),
  ]);
  const localPoint = await geocodeAddress('1 Synthetic Example Street, London, ON N6A 1A1', {
    index: localIndex,
    fetchImpl: async () => { localCalls += 1; return { ok: false }; },
  });
  assert.deepEqual(localPoint, { lat: 42.9842, lng: -81.2497 });
  assert.equal(lookupLocal('9 Outside Road, Toronto', localIndex), null);
  const building = pointFromFeature({
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates: [[[-81.25, 42.984], [-81.249, 42.984], [-81.249, 42.985], [-81.25, 42.984]]] },
    properties: { 'addr:housenumber': '2', 'addr:street': 'Synthetic Example Street', 'addr:city': 'London' },
  });
  assert.equal(lookupLocal('2 Synthetic Example Street, London', indexFromPoints([building])).lat, building.lat);
  assert.equal(localCalls, 0);
  let calls = 0;
  const blocked = await geocodeAddress('Synthetic 1 Example Street', {
    baseUrl: 'https://nominatim.openstreetmap.org',
    fetchImpl: async () => { calls += 1; return { ok: true, json: async () => [] }; },
  });
  assert.equal(blocked, null);
  assert.equal(calls, 0);
  const point = await geocodeAddress('Synthetic 1 Example Street', {
    baseUrl: 'https://nominatim.internal.example',
    fetchImpl: async url => {
      assert.equal(url.hostname, 'nominatim.internal.example');
      assert.equal(url.searchParams.get('countrycodes'), 'ca');
      return { ok: true, json: async () => [{ lat: '43.5', lon: '-81.25' }] };
    },
  });
  assert.deepEqual(point, { lat: 43.5, lng: -81.25 });
  const outside = await geocodeAddress('Synthetic 1 Example Street', {
    baseUrl: 'https://nominatim.internal.example',
    fetchImpl: async () => ({ ok: true, json: async () => [{ lat: '10', lon: '-81' }] }),
  });
  assert.equal(outside, null);

  const state = createBoardState();
  ingest(state, 'trreb_idx', [{
    id: 'SYNTH-1',
    ListOfficeName: 'Synthetic Brokerage',
    InternetAddressDisplayYN: true,
    UnparsedAddress: 'Synthetic 1 Example Street',
    StandardStatus: 'Active',
  }, {
    id: 'SYNTH-HIDE',
    ListOfficeName: 'Synthetic Brokerage',
    InternetAddressDisplayYN: false,
    UnparsedAddress: 'Synthetic Hidden Road',
    StandardStatus: 'Active',
  }], NOW);
  const seen = [];
  await geocodeStoredRecords(state, 'trreb_idx', async address => {
    seen.push(address);
    return { lat: 43.1, lng: -81.2 };
  }, NOW);
  assert.deepEqual(seen, ['Synthetic 1 Example Street']);
  assert.equal(state.trreb_idx.records.find(record => record.id === 'SYNTH-HIDE').lat, undefined);
  assert.equal(state.trreb_idx.records.find(record => record.id === 'SYNTH-1').source_board, 'trreb');
  assert.equal(state.sarnia_idx.records.length, 0);

  const other = createBoardState();
  const rows = await fillMissingCoordinates([
    { id: 'SYNTH-9', address: 'Synthetic 9 Example Street', listOfficeName: 'Synthetic Brokerage', lat: null, lng: null, status: 'Active' },
    { id: 'SYNTH-0', address: null, listOfficeName: 'Synthetic Brokerage', lat: 43, lng: -81, status: 'Active' },
  ], {
    state: other,
    namespace: 'trreb_idx',
    now: NOW,
    geocode: async () => ({ lat: 42.9, lng: -82.1 }),
  });
  assert.equal(rows[0].lat, 42.9);
  assert.equal(rows[1].lat, null);
  assert.equal(other.trreb_idx.records.length, 1);
  assert.equal(other.trreb_idx.records[0].licence_type, 'idx');
  assert.equal(JSON.stringify(other).includes('Synthetic Hidden Road'), false);
});

test('the local index places public towns inside the map', () => {
  const index = loadLocalIndex();
  const london = lookupLocal('London', index);
  const bend = lookupLocal('Grand Bend', index);
  const hall = lookupLocal('300 Dufferin Avenue, London', index);
  assert.ok(london && london.lat > 42.9 && london.lat < 43.1 && london.lng > -81.4 && london.lng < -81.1);
  assert.ok(bend && bend.lat > 43.2 && bend.lat < 43.4 && bend.lng > -81.9 && bend.lng < -81.6);
  assert.ok(hall && Math.abs(hall.lat - london.lat) < 0.05 && Math.abs(hall.lng - london.lng) < 0.05);
  assert.equal(JSON.stringify(hall).includes('ListingKey'), false);
});

test('map pins skip hidden and expired rows and follow the map bounds', async () => {
  const listings = [
    { id: 'SYNTH-1', address: 'Synthetic 1 Example Street', listOfficeName: 'Synthetic Brokerage', lat: 43, lng: -81.2, status: 'Active' },
    { id: 'SYNTH-2', address: null, listOfficeName: 'Synthetic Brokerage', lat: 43.1, lng: -81.3, status: 'Active' },
    { id: 'SYNTH-3', address: 'Synthetic 3 Example Street', listOfficeName: 'Synthetic Brokerage', lat: 44, lng: -80, status: 'Expired' },
  ];
  assert.deepEqual(mapPins(listings).map(pin => pin.id), ['SYNTH-1']);
  const viewed = listingsInView(listings, { west: -81.3, south: 42.9, east: -81.1, north: 43.1 });
  assert.deepEqual(viewed.map(row => row.id), ['SYNTH-1', 'SYNTH-2']);
  const clusters = clusterPins([
    { id: 'SYNTH-1', lat: 43, lng: -81.2, listOfficeName: 'Synthetic Brokerage' },
    { id: 'SYNTH-4', lat: 43.0001, lng: -81.2001, listOfficeName: 'Synthetic Brokerage' },
  ], 8);
  assert.equal(clusters.length, 1);
  assert.equal(clusters[0].count, 2);
  const css = await fs.readFile('app/claude.css', 'utf8');
  const board = await fs.readFile('components/AreaBoard.tsx', 'utf8');
  const style = await fs.readFile('lib/map-search.mjs', 'utf8');
  assert.match(css, /\.search-split \{ display: grid; grid-template-columns: minmax\(0, 1\.1fr\) minmax\(280px, 0\.9fr\)/);
  assert.match(css, /\.search-split\.is-list \.search-map \{ display: none/);
  assert.match(board, /trreb_idx\.disclaimer/);
  assert.match(board, /Listing brokerage: \{pin\.listOfficeName\}/);
  assert.match(style, /pmtiles:\/\//);
  assert.match(style, /\/api\/map\/tiles\//);
  assert.doesNotMatch(style, /tiles\.openfreemap\.org/);
  const header = await readTileRange(tileArchivePath(), 'bytes=0-6');
  assert.equal(header.status, 206);
  assert.equal(Buffer.from(header.body).toString(), 'PMTiles');
  const stored = createBoardState();
  const fixtureIndex = indexFromPoints([
    pointFromOpl('n1 v1 dV x-81.24970 y42.98420 Taddr:housenumber=1,addr:street=Synthetic Example Street,addr:city=London'),
  ]);
  const placed = await fillMissingCoordinates([
    { id: 'SYNTH-9', address: '1 Synthetic Example Street, London', listOfficeName: 'Synthetic Brokerage', lat: null, lng: null, status: 'Active' },
    { id: 'SYNTH-E', address: '1 Synthetic Example Street, London', listOfficeName: 'Synthetic Brokerage', lat: null, lng: null, status: 'Expired' },
  ], { state: stored, namespace: 'trreb_idx', now: NOW, index: fixtureIndex });
  assert.equal(placed[0].lat, 42.9842);
  assert.equal(placed[1].lat, null);
  assert.equal(stored.trreb_idx.records.length, 1);
});
