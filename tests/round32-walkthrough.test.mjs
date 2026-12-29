import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { activeListingQuery, searchActiveResidential } from '../lib/active-listings.mjs';
import { renderSeoPageHtml } from '../lib/seo-render.mjs';
import { pageByPath } from '../lib/seo-catalog.mjs';
import { readablePlace } from '../lib/community-search.mjs';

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
    CityRegion: 'Byron',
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

test('a town name search returns the matching active fixture', async () => {
  assert.equal(readablePlace('grand-bend'), 'Grand Bend');
  const area = activeListingQuery({ city: 'Lambton Shores', community: 'Grand Bend' }).get('$filter');
  assert.equal(activeListingQuery({ city: 'Grand Bend' }).get('$filter'), area);
  const filter = decodeURIComponent(area);
  const named = activeListingQuery({ q: 'Grand Bend' }).get('$filter');
  assert.match(filter, /CityRegion eq 'Grand Bend'/);
  assert.match(filter, /City eq 'Lambton Shores'/);
  assert.doesNotMatch(filter, /City eq 'Grand Bend'/);
  assert.match(named, /CityRegion eq 'Grand Bend'/);
  assert.match(named, /contains\(UnparsedAddress,'Grand Bend'\)/);
  assert.doesNotMatch(named, /City eq 'London'/);
  assert.doesNotMatch(named, /City eq 'Lambton Shores'/);
  const result = await searchActiveResidential({ q: 'Grand Bend' }, {
    env: { AMPRE_IDX_TOKEN: 'idx-token' },
    fetchImpl: feed([
      listing({ ListingKey: 'BEND1', City: 'Lambton Shores', CityRegion: 'Grand Bend', UnparsedAddress: '9 Fixture Lane' }),
      listing({ ListingKey: 'FRANKS1', City: 'Lambton Shores', CityRegion: 'Port Franks', UnparsedAddress: '4 Fixture Shore' }),
      listing({ ListingKey: 'LONDON1', City: 'London', CityRegion: 'Byron' }),
    ]),
    now: NOW,
  });
  assert.deepEqual(result.listings.map(row => row.id), ['BEND1']);
  const fromCity = await searchActiveResidential({ city: 'Grand Bend' }, {
    env: { AMPRE_IDX_TOKEN: 'idx-token' },
    fetchImpl: feed([
      listing({ ListingKey: 'BEND1', City: 'Lambton Shores', CityRegion: 'Grand Bend', UnparsedAddress: '9 Fixture Lane' }),
      listing({ ListingKey: 'FRANKS1', City: 'Lambton Shores', CityRegion: 'Port Franks', UnparsedAddress: '4 Fixture Shore' }),
      listing({ ListingKey: 'LONDON1', City: 'London' }),
    ]),
    now: NOW,
  });
  assert.deepEqual(fromCity.listings.map(row => row.id), ['BEND1']);
});

test('team pages do not publish direct agent emails, direct phones, or the old LinkedIn URL', async () => {
  const files = [
    'components/TeamGrid.tsx',
    'components/TeamStrip.tsx',
    'app/agents/[slug]/page.tsx',
    'lib/structured-data.mjs',
    'components/Chrome.tsx',
  ];
  const banned = ['519 636 6297', '519 670 2290', 'the-closers-real-estate-professionals', 'sam@primebrokerage.ca', 'julie@primebrokerage.ca'];
  for (const file of files) {
    const source = await fs.readFile(file, 'utf8');
    for (const phrase of banned) assert.equal(source.includes(phrase), false, file + ' ' + phrase);
  }
  const team = await fs.readFile('components/TeamGrid.tsx', 'utf8');
  assert.equal(team.includes('Open a profile to contact someone directly'), false);
  assert.match(team, /Connect with PRIME/);
  const profile = await fs.readFile('app/agents/[slug]/page.tsx', 'utf8');
  assert.match(profile, /AgentProfile/);
  assert.equal(profile.includes('Contact this agent'), false);
  assert.equal(profile.includes('Reach '), false);
  const roster = await fs.readFile('lib/roster.mjs', 'utf8');
  assert.match(roster, /Justin Konikow and Shannon Grogan are co-founders/);
  assert.match(roster, /Co-founders, PRIME Real Estate/);
});

test('commercial search stays on the site and sold copy is for agents', async () => {
  const properties = renderSeoPageHtml(pageByPath('/commercial/properties/'));
  assert.equal(properties.includes('idxbroker'), false);
  assert.equal(properties.includes('does not embed it'), false);
  const sell = await fs.readFile('components/ServiceHub.tsx', 'utf8');
  assert.match(sell, /Commercial property, on this site/);
  assert.equal(sell.includes('idxbroker'), false);
  const sold = await fs.readFile('app/sold/page.tsx', 'utf8');
  const panel = await fs.readFile('components/AgentCompPanel.tsx', 'utf8');
  const gate = await fs.readFile('lib/sold-gate.mjs', 'utf8');
  const agents = await fs.readFile('app/sold/agents/page.tsx', 'utf8');
  const blob = sold + panel + gate + agents;
  assert.equal(blob.includes('idxbroker'), false);
  assert.equal(blob.includes('A PropTx reviewer uses the separate account configured on this server'), false);
  assert.equal(blob.includes('A missing price stays missing'), false);
  assert.equal(blob.includes('Unlicensed staff are blocked'), false);
  assert.match(panel, /PRIME Agent Sold Search/);
  assert.match(panel, /one-time sign-in link/);
  assert.match(panel, /30 minutes/);
  assert.match(sold, /Create a free PRIME account/);
  assert.match(agents, /Sign in with your PRIME administrator email/);
  const css = await fs.readFile('src/responsive.css', 'utf8');
  assert.match(css, /grid-template-columns: 1fr !important/);
  assert.match(css, /footer-grid \{ display: grid !important/);
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  assert.equal(chrome.includes('<details className="footer-fold footer-col"'), true);
  assert.match(chrome, /footer-col/);
  assert.match(chrome, /About/);
  const claude = await fs.readFile('app/claude.css', 'utf8');
  assert.match(claude, /\.footer-heading \{[^}]*color: #fff/);
  assert.match(claude, /main\.account-page\) \.context-bar \{ display: none !important/);
  const account = await fs.readFile('app/account/page.tsx', 'utf8');
  assert.match(account, /account-page/);
});

test('changed copy has no em dash and keeps the office address', async () => {
  const files = [
    'app/join/page.tsx',
    'components/ServiceHub.tsx',
    'components/TeamGrid.tsx',
    'app/investing/page.tsx',
    'app/buyers/page.tsx',
    'components/Chrome.tsx',
    'app/sold/page.tsx',
  ];
  for (const file of files) {
    const source = await fs.readFile(file, 'utf8');
    assert.equal(source.includes('\u2014'), false, file);
    assert.equal(source.includes('\u2013'), false, file);
  }
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  assert.match(chrome, /302-200 Villagewalk Boulevard, London, ON N5X 0A6/);
  assert.match(chrome, /WEBSITE_PHONE_DISPLAY/);
});
