import test from 'node:test';
import assert from 'node:assert/strict';
import { FIXTURE_AS_OF, FIXTURE_EXPECTATIONS, buildSoldFixture } from '../lib/sold-fixtures.mjs';
import {
  FEED_PAGE_SIZE, SOLD_UNDERFETCH, UI_PAGE_SIZE, classifySoldRow, createAmpreSoldFeed,
  createFixtureSoldFeed, searchMemberSold, soldToCsv, walkSoldFeed,
} from '../lib/sold-search.mjs';
import { loginMember, readMemberSession } from '../lib/member-session.mjs';

const PASSWORD = 'Local-preview-1';
const env = { MEMBER_DEMO_PASSWORD: PASSWORD, SOLD_SEARCH_SOURCE: 'fixture' };
const now = Date.parse('2026-12-06T15:00:00Z');

function session() {
  return loginMember({ email: 'alex@primebrokerage.ca', password: PASSWORD, env, now }).payload;
}

test('a 90-day London fixture search returns every displayable sale, not one page of 24', async () => {
  const result = await searchMemberSold(
    { city: 'London', preset: '90' },
    { session: session(), now, fetchPage: createFixtureSoldFeed(), today: FIXTURE_AS_OF },
  );
  assert.ok(result.displayableCount > UI_PAGE_SIZE);
  assert.ok(result.displayableCount <= 100);
  assert.equal(result.inquiryCap, 100);
  assert.equal(result.capped, true);
  assert.equal(result.listings.length, UI_PAGE_SIZE);
  assert.equal(result.pageCount, Math.ceil(result.displayableCount / UI_PAGE_SIZE));
  assert.ok(result.feedMatchCount > 100);
  assert.ok(result.feedMatchCount > result.displayableCount);
  const page2 = await searchMemberSold(
    { city: 'London', preset: '90', page: '2' },
    { session: session(), now, fetchPage: createFixtureSoldFeed(), today: FIXTURE_AS_OF },
  );
  const ids = new Set(result.listings.map(row => row.id));
  assert.equal(page2.listings.some(row => ids.has(row.id)), false);
  assert.equal(page2.displayableCount, result.displayableCount);
  assert.ok(result.displayable.some(row => row.coordinates && row.coordinates.lng < 0));
  assert.equal(result.displayable.filter(row => row.address === null).every(row => row.coordinates === null), true);
});

test('feed paging continues after a full page when nextLink is absent', async () => {
  const rows = Array.from({ length: 250 }, (_, index) => ({ ListingKey: 'K' + index }));
  let calls = [];
  const walked = await walkSoldFeed(async ({ top, skip, includeCount }) => {
    calls.push({ top, skip, includeCount });
    return { value: rows.slice(skip, skip + top), count: includeCount ? rows.length : null };
  });
  assert.deepEqual(calls.map(call => call.top), [FEED_PAGE_SIZE, FEED_PAGE_SIZE, FEED_PAGE_SIZE]);
  assert.equal(calls[2].skip, 200);
  assert.equal(calls[0].includeCount, true);
  assert.equal(walked.rows.length, 250);
  assert.equal(walked.count, 250);
  assert.equal(SOLD_UNDERFETCH.firstPageShown, 24);
  assert.match(SOLD_UNDERFETCH.reason, /nextLink/);
  assert.match(SOLD_UNDERFETCH.reason, /100/);
});

test('repeated provider rows fail closed instead of padding the count', async () => {
  await assert.rejects(walkSoldFeed(async () => ({ value: [{ ListingKey: 'SAME' }, { ListingKey: 'SAME' }], count: 2 })), /repeated/);
});

test('rentals, missing permission, missing brokerage and city boundaries stay out', () => {
  const base = buildSoldFixture().find(row => row.ListingKey === 'SYN-LON-0001');
  assert.equal(classifySoldRow({ ...base, TransactionType: 'For Lease' }, 'London', {}).keep, false);
  assert.equal(classifySoldRow({ ...base, TransactionType: 'For Lease' }, 'London', {}).reason, 'rental');
  assert.equal(classifySoldRow({ ...base, InternetEntireListingDisplayYN: false }, 'London', {}).reason, 'permission');
  assert.equal(classifySoldRow({ ...base, ListOfficeName: '   ' }, 'London', {}).reason, 'attribution');
  assert.equal(classifySoldRow({ ...base, City: 'Londonderry' }, 'London', {}).reason, 'outOfMarket');
  assert.equal(classifySoldRow({ ...base, PropertyType: 'Commercial' }, 'London', {}).reason, 'nonResidential');
  const hiddenAddress = classifySoldRow({ ...base, InternetAddressDisplayYN: false, UnparsedAddress: 'Synthetic secret' }, 'London', {});
  assert.equal(hiddenAddress.keep, true);
  assert.equal(hiddenAddress.listing.address, null);
  assert.equal(hiddenAddress.listing.coordinates, null);
  assert.equal(JSON.stringify(hiddenAddress).includes('secret'), false);
  const missingPrice = classifySoldRow({ ...base, ClosePrice: null }, 'London', {});
  assert.equal(missingPrice.listing.soldPrice, null);
});

test('Grand Bend and Exeter stay inside their communities', async () => {
  const grandBend = await searchMemberSold(
    { city: 'Grand Bend', preset: '365' },
    { session: session(), now, fetchPage: createFixtureSoldFeed(), today: FIXTURE_AS_OF },
  );
  assert.equal(grandBend.displayableCount, FIXTURE_EXPECTATIONS.grandBend);
  assert.ok(grandBend.displayable.every(row => row.city === 'Lambton Shores'));
  const exeter = await searchMemberSold(
    { city: 'Exeter', preset: '365' },
    { session: session(), now, fetchPage: createFixtureSoldFeed(), today: FIXTURE_AS_OF },
  );
  assert.equal(exeter.displayableCount, FIXTURE_EXPECTATIONS.exeter);
  assert.ok(exeter.displayable.every(row => row.city === 'South Huron'));
});

test('price, beds and baths filter without turning a missing number into zero', async () => {
  const result = await searchMemberSold(
    { city: 'London', preset: '90', minPrice: '700000', minBeds: '4', minBaths: '2' },
    { session: session(), now, fetchPage: createFixtureSoldFeed(), today: FIXTURE_AS_OF },
  );
  assert.ok(result.displayableCount > 0);
  assert.ok(result.displayable.every(row => row.soldPrice >= 700000 && row.beds >= 4 && row.baths >= 2));
  const csv = soldToCsv(result.displayable);
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, result.displayableCount + 1);
  assert.equal(lines[0].startsWith('Address,City,Sold price'), true);
  assert.equal(csv.includes('=cmd'), false);
});

test('CSV covers the whole filtered set and neutralizes spreadsheet formulas', () => {
  const csv = soldToCsv([
    { address: '=1+1', city: 'London', soldPrice: null, listPrice: 10, soldDate: '2026-10-01', beds: null, baths: 2, daysOnMarket: null, propertyType: 'Residential', listOfficeName: 'Office', listAgentName: null, soldToListPercent: null },
  ]);
  assert.match(csv, /'=1\+1/);
  assert.match(csv, /,London,,10,2026-10-01,,2,,/);
});

test('member search rejects signed-out, expired and out-of-scope sessions before any feed call', async () => {
  let calls = 0;
  const fetchPage = async () => { calls += 1; return { value: [], count: 0 }; };
  await assert.rejects(searchMemberSold({ city: 'London' }, { session: null, now, fetchPage, today: FIXTURE_AS_OF }), error => error.status === 401);
  const expired = { ...session(), expiresAt: now - 1 };
  await assert.rejects(searchMemberSold({ city: 'London' }, { session: expired, now, fetchPage, today: FIXTURE_AS_OF }), error => error.status === 401);
  await assert.rejects(searchMemberSold({ city: 'Toronto' }, { session: session(), now, fetchPage, today: FIXTURE_AS_OF }), error => error.status === 403);
  assert.equal(calls, 0);
});

test('live adapter refuses to call the feed without approval and stays on the AMPRE host', async () => {
  assert.throws(() => createAmpreSoldFeed({ env: {}, fetchImpl: async () => { throw new Error('called'); } }), error => error.status === 503);
  let requested = '';
  const fetchPage = createAmpreSoldFeed({
    env: { TREB_VOW_TOKEN: 'synthetic-token', VOW_MEMBER_DISPLAY_APPROVED: '1', TREB_VOW_BASE_URL: 'https://query.ampre.ca/odata' },
    fetchImpl: async url => {
      requested = url;
      return { ok: true, headers: { get: () => new Date().toUTCString() }, json: async () => ({ value: [], '@odata.count': 0 }) };
    },
  });
  await fetchPage({ city: 'London', filters: {}, top: 100, skip: 0, includeCount: true });
  const url = new URL(requested);
  assert.equal(url.hostname, 'query.ampre.ca');
  assert.equal(url.searchParams.get('$top'), '100');
  assert.equal(url.searchParams.get('$count'), 'true');
  assert.match(url.searchParams.get('$select'), /Latitude/);
  assert.equal(requested.includes('synthetic-token'), false);
  assert.throws(() => createAmpreSoldFeed({
    env: { TREB_VOW_TOKEN: 'synthetic-token', VOW_MEMBER_DISPLAY_APPROVED: '1', TREB_VOW_BASE_URL: 'https://evil.example/odata' },
    fetchImpl: async () => { throw new Error('called'); },
  }), error => error.status === 503);
});

test('fixture sign-in expires after 60 minutes and is not issued for a live token', () => {
  const { token, payload } = loginMember({ email: 'alex@primebrokerage.ca', password: PASSWORD, env, now });
  assert.equal(readMemberSession(token, env, now).email, payload.email);
  assert.equal(readMemberSession(token, env, now + 59 * 60 * 1000).email, payload.email);
  assert.equal(readMemberSession(token, env, now + 60 * 60 * 1000), null);
  assert.equal(readMemberSession(token + 'x', env, now), null);
  assert.throws(() => loginMember({ email: 'alex@primebrokerage.ca', password: PASSWORD, env: { ...env, TREB_VOW_TOKEN: 'nope' }, now }), error => error.status === 503);
  assert.throws(() => loginMember({ email: 'alex@primebrokerage.ca', password: 'wrong-password', env, now }), error => error.status === 401);
  assert.throws(() => loginMember({ email: 'alex@primebrokerage.ca', password: PASSWORD, env: { ...env, MEMBER_DEMO_PASSWORD: 'short' }, now }), error => error.status === 503);
});
