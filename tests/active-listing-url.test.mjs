import test from 'node:test';
import assert from 'node:assert/strict';
import { activeListingRequestUrl } from '../lib/active-listings.mjs';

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
