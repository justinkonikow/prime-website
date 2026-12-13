import test from 'node:test';
import assert from 'node:assert/strict';
import { activeListingRequestUrl, classListingRequestUrl, typeCountRequestUrl, countFromPayload, searchActiveClass } from '../lib/active-listings.mjs';

function assertODataUrl(url) {
  const parsed = new URL(url);
  assert.equal(parsed.protocol, 'https:');
  assert.equal(parsed.hostname, 'query.ampre.ca');
  assert.equal(parsed.pathname, '/odata/Property');
  assert.equal(url.includes('+'), false, 'spaces must not be form-urlencoded plus signs');
  assert.equal(url.includes('%24'), false, '$ must stay literal for AMPRE');
  assert.match(url, /\$filter=/);
  assert.match(url, /\$select=/);
  assert.match(url, /\$top=/);
  assert.match(url, /\$count=true/);
  assert.match(url, /%20/);
}

test('the IDX request uses literal dollar parameters and percent-encoded spaces', () => {
  const url = activeListingRequestUrl({});
  assertODataUrl(url);
  assert.match(url, /Residential%20Freehold/);
  assert.match(url, /Condo%20%26%20Other/);
  assert.match(url, /StandardStatus%20eq%20'Active'/);
  assert.match(url, /\$orderby=ModificationTimestamp%20desc%2CListingKey%20asc/);
  assert.match(url, /\$top=100/);
  const city = activeListingRequestUrl({ city: 'Grand Bend' });
  assertODataUrl(city);
  assert.match(city, /Grand%20Bend/);
  assert.doesNotMatch(city, /Grand\+Bend/);
  const detail = activeListingRequestUrl({}, 'ABC-123');
  assertODataUrl(detail);
  assert.match(detail, /ListingKey%20eq%20'ABC-123'/);
  assert.match(detail, /\$top=1/);
  assert.doesNotMatch(detail, /\$orderby=/);
});

test('farm and commercial counts stay aggregate and the class query does not ask for sold rows', () => {
  const farm = classListingRequestUrl('farm', { cities: ['Goderich', 'South Huron'] });
  assertODataUrl(farm);
  assert.match(farm, /PropertyType%20eq%20'Farm'/);
  assert.match(farm, /PropertySubType%20eq%20'Vacant%20Land'/);
  assert.match(farm, /PropertySubType%20eq%20'Land'/);
  assert.match(farm, /City%20eq%20'Goderich'/);
  assert.match(farm, /City%20eq%20'South%20Huron'/);
  assert.doesNotMatch(farm, /Sold/);
  const commercial = classListingRequestUrl('commercial');
  assertODataUrl(commercial);
  assert.match(commercial, /startswith\(PropertyType%2C'Commercial'\)/);
  const countUrl = typeCountRequestUrl('PropertySubType', 'Vacant Land');
  assert.equal(countUrl.includes('%24filter'), false);
  assert.match(countUrl, /\$filter=/);
  assert.match(countUrl, /\$count=true/);
  assert.match(countUrl, /\$top=1/);
  assert.match(countUrl, /PropertySubType%20eq%20'Vacant%20Land'/);
  assert.match(countUrl, /StandardStatus%20eq%20'Active'/);
  const summary = countFromPayload({
    '@odata.count': 4,
    value: [{ PropertySubType: 'Vacant Land', UnparsedAddress: '1 Secret Street', ListingKey: 'SECRET-KEY', ListPrice: 10 }],
  });
  assert.equal(summary, 4);
  assert.equal(countFromPayload({ value: [{ UnparsedAddress: '1 Secret Street' }] }), null);
});

test('a class search hides an incomplete total and keeps a land subtype row', async () => {
  const now = Date.parse('2026-12-13T15:00:00Z');
  function row(key, sub) {
    return {
      ListingKey: key,
      StandardStatus: 'Active',
      TransactionType: 'For Sale',
      PropertyType: 'Residential',
      PropertySubType: sub,
      InternetEntireListingDisplayYN: true,
      InternetAddressDisplayYN: false,
      ListOfficeName: 'Example Brokerage',
      City: 'Goderich',
      ModificationTimestamp: new Date(now).toISOString(),
    };
  }
  function feed(count, rows) {
    return async () => ({
      ok: true,
      status: 200,
      headers: { get: () => new Date(now).toUTCString() },
      json: async () => ({ '@odata.count': count, value: rows }),
    });
  }
  const partial = await searchActiveClass('farm', {}, {
    env: { AMPRE_IDX_TOKEN: 'idx-token' },
    now,
    fetchImpl: feed(12, [row('A', 'Land'), row('B', 'Vacant Land'), row('C', 'Retail')]),
  });
  assert.equal(partial.available, true);
  assert.equal(partial.count, 2);
  assert.equal(partial.capped, true);
  assert.equal(partial.listings.length, 2);
  assert.equal(JSON.stringify(partial).includes('idx-token'), false);
  const complete = await searchActiveClass('farm', {}, {
    env: { AMPRE_IDX_TOKEN: 'idx-token' },
    now,
    fetchImpl: feed(1, [row('A', 'Farm')]),
  });
  assert.equal(complete.count, 1);
  assert.equal(complete.capped, false);
});
