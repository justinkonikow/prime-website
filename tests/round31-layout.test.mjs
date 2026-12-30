import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { searchActiveResidential } from '../lib/active-listings.mjs';
import { featuredMix } from '../lib/featured-listings.mjs';

const NOW = Date.parse('2026-12-13T15:00:00Z');

function listing(overrides = {}) {
  return {
    ListingKey: 'ACTIVE1',
    StandardStatus: 'Active',
    MlsStatus: 'Active',
    TransactionType: 'For Sale',
    PropertyType: 'Residential',
    InternetEntireListingDisplayYN: true,
    InternetAddressDisplayYN: true,
    ListOfficeName: 'Example Brokerage',
    ListAgentFullName: 'Synthetic Agent',
    ListPrice: 500000,
    UnparsedAddress: '1 Synthetic Street',
    City: 'London',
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

test('home featured cards are active listings only and are not sold cards', async () => {
  const page = await fs.readFile('app/page.tsx', 'utf8');
  const featured = page.slice(page.indexOf('async function FeaturedHomes'));
  assert.match(featured, /searchActiveListings\(\{ primeOnly: true, asset: 'all', transaction: 'all'/);
  assert.match(featured, /featuredMix\(feed\.listings\)/);
  assert.match(featured, /className="featured-grid listing-card-grid"/);
  assert.match(featured, /ListingCard/);
  assert.match(await fs.readFile('components/ListingCard.tsx', 'utf8'), /data-listing-card="true"/);
  assert.match(featured, /\/listings\/' \+ listing\.id/);
  assert.match(page, /href="\/featured-listings\/"/);
  assert.match(page, /View PRIME featured listings/);
  assert.match(page, /Browse all listings/);
  assert.equal(featured.includes('sold-card'), false);
  assert.match(featured, /feed\.live \? mix\.listings : \[\]/);

  const result = await searchActiveResidential({ city: 'London', asset: 'residential', transaction: 'sale' }, {
    env: { AMPRE_IDX_TOKEN: 'idx-token' },
    fetchImpl: feed([
      listing(),
      listing({ ListingKey: 'SOLD1', StandardStatus: 'Sold', MlsStatus: 'Sold', City: 'London' }),
      listing({ ListingKey: 'EXPIRED1', StandardStatus: 'Expired', City: 'London' }),
    ]),
    now: NOW,
  });
  const mix = featuredMix(result.listings);
  assert.equal(result.live, true);
  assert.deepEqual(result.listings.map(row => row.id), ['ACTIVE1']);
  assert.deepEqual(mix.listings.map(row => row.id), ['ACTIVE1']);
  assert.equal(JSON.stringify(mix).includes('SOLD1'), false);
  assert.equal(JSON.stringify(mix).includes('Sold'), false);
});

test('r31 layout rules keep the shared tokens ahead of the older stylesheet', async () => {
  const css = await fs.readFile('app/claude.css', 'utf8');
  assert.match(css, /main\.form-page\.page \{[\s\S]*margin-left: 0/);
  assert.match(css, /main\.form-page\.page \.account-desk,\s*main\.form-page\.page \.account-welcome \{\s*padding-inline: 0/);
  assert.match(css, /\.start-areas p a\.see-all \{[\s\S]*display: inline-flex/);
  assert.match(css, /\.start-areas p a\.see-all \{[\s\S]*border: 0/);
  assert.match(css, /\.hc-search \.hc-search-btn\.btn--lg[\s\S]*min-height: 56px/);
  assert.match(css, /\.featured-grid \{[\s\S]*grid-template-columns: 1fr/);
  assert.match(css, /repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.sold-prompt a\.btn--primary,\s*\[data-sold-gate\] a\.btn--primary \{[\s\S]*min-height: 48px/);
  assert.match(css, /body:has\(\.nav-links\.open\) \.context-bar/);
  assert.match(css, /\.agent-social a[\s\S]*min-height: 44px/);
  assert.match(css, /\.agent-social svg \{ width: 22px; height: 22px/);
  assert.match(css, /main\.lead-page\.form-page\.page \{[\s\S]*padding-top: 24px/);
  const team = await fs.readFile('components/TeamGrid.tsx', 'utf8');
  assert.equal(team.includes('agent-social'), false);
  assert.equal(team.includes('instagram.com/primebrokerage'), false);
  assert.equal(team.includes('youtube.com/@PrimeRealEstate'), false);
  assert.match(team, /WEBSITE_PHONE_TEL/);
  assert.match(team, /agentEmail=\{agent\.email\}/);
  assert.equal(team.includes('the-closers-real-estate-professionals'), false);
  assert.equal(team.includes('position: absolute'), false);
  for (const file of ['app/home-valuation/page.tsx', 'app/contact-us/page.tsx', 'app/account/page.tsx']) {
    const source = await fs.readFile(file, 'utf8');
    assert.match(source, /lead-page/, file);
    assert.match(source, /form-page/, file);
  }
  for (const file of ['app/buyers/page.tsx', 'app/alerts/page.tsx']) {
    assert.match(await fs.readFile(file, 'utf8'), /form-page/, file);
  }
});
