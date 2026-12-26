import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { allPages } from '../lib/seo-catalog.mjs';

const banned = [
  /Set up listing alerts/,
  /Save this search/,
  /Get new [^<\n]{0,40}listings first/,
  /This alert covers/,
  /hear about it first/i,
  /one alert that covers/,
  /listing alerts/i,
  /Start with Byron/,
  /The page is on primebrokerage\.ca/,
];

test('visitor copy does not promise an automatic listing alert', async () => {
  const files = [
    'components/SaveSearch.tsx',
    'components/AreaPilot.tsx',
    'components/CommunityPilot.tsx',
    'components/MobileActionBar.tsx',
    'components/ListingActions.tsx',
    'components/ListingsBrowser.tsx',
    'components/Chrome.tsx',
    'components/ValuationForm.tsx',
    'app/page.tsx',
    'app/alerts/page.tsx',
    'components/pilots/byron.tsx',
    'components/pilots/huron-county-farms.tsx',
    'app/waterfront/page.tsx',
    'lib/alerts.mjs',
    'lib/page-metadata.mjs',
  ];
  const combined = (await Promise.all(files.map(file => fs.readFile(file, 'utf8')))).join('\n');
  for (const pattern of banned) assert.doesNotMatch(combined, pattern);
  assert.match(combined, /Thanks\. A local PRIME advisor will watch the market and send matches tailored to you\./);
  assert.doesNotMatch(combined, /This isn't an automated alert/);
  assert.match(combined, /As they come up/);
  assert.match(combined, /Weekly summary/);
  assert.match(combined, /Just call me/);
  assert.match(combined, /Call 519-473-9992/);
  assert.match(combined, /farm: 'farms_land'/);
  assert.match(combined, /step-progress/);
  assert.match(combined, /Rural lot without a street address/);
  assert.doesNotMatch(await fs.readFile('lib/alerts.mjs', 'utf8'), /PRIME saved your alert|Recurring listing emails/);
});

test('community pages use the pilot title and a real description', () => {
  const pages = allPages();
  const communities = pages.filter(page => page.pageTemplate === 'community_hub' || page.pageTemplate === 'community_asset');
  assert.ok(communities.length >= 60);
  for (const page of communities) {
    assert.equal(page.title.length <= 60, true, page.path);
    assert.equal(page.title.includes('..'), false, page.path);
    assert.equal(page.title.length <= 60, true, page.path);
    assert.equal(page.description.includes('The page is on'), false, page.path);
    assert.equal(page.description.includes('..'), false, page.path);
  }
  assert.equal(pages.some(page => String(page.description).includes('The page is on')), false);
  assert.equal(pages.some(page => String(page.description).includes('..')), false);
});
