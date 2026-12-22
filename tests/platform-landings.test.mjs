import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const pages = [
  ['app/farms/page.tsx', '/images/homepage/asset-farms.jpg', 'Farms and land'],
  ['app/commercial/page.tsx', '/images/homepage/asset-commercial.jpg', 'Commercial property'],
  ['app/waterfront/page.tsx', '/images/homepage/asset-recreational.jpg', 'Waterfront Homes and Cottages for Sale in Southwestern Ontario'],
  ['app/new-development/page.tsx', '/images/homepage/asset-new-development.jpg', 'Custom builds, subdivisions, and condo developments'],
  ['app/sellers/page.tsx', '/images/areas/sellers-hero.jpg', 'Sell Your Home in Southwestern Ontario'],
];

test('asset-class landings use PRIME photography and platform voice', async () => {
  const landing = await fs.readFile('components/PlatformLanding.tsx', 'utf8');
  const notices = await fs.readFile('components/LegalFinePrint.tsx', 'utf8');
  assert.match(await fs.readFile('app/layout.tsx', 'utf8'), /LegalFinePrint/);
  assert.match(notices, /VOW_RELIABLE_NOTICE/);
  assert.match(notices, /VOW_BONA_FIDE_NOTICE/);
  assert.match(notices, /VOW_NOT_FULL_ACCESS_NOTICE/);
  assert.match(notices, /VOW_COPYRIGHT_NOTICE/);
  assert.match(landing, /hero-proof/);
  assert.match(landing, /platform-hero/);
  assert.doesNotMatch(landing, /listingsFirst\) \{/);
  for (const [file, image, title] of pages) {
    const source = await fs.readFile(file, 'utf8');
    assert.match(source, new RegExp(image.replace(/[.]/g, '\\.')));
    assert.match(source, new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(source, /PlatformLanding/);
    assert.doesNotMatch(source, /lorem|Brucefield|Driftwood|Pinetree|HULS/i);
    assert.doesNotMatch(source, /fetched live|Real MLS/);
  }
  const development = await fs.readFile('app/new-development/page.tsx', 'utf8');
  assert.match(development, /id="crown-sunningdale"/);
  assert.match(development, /id="landings-port-stanley"/);
  assert.match(development, /custom new builds/i);
  assert.match(development, /subdivisions/i);
  assert.match(development, /condo developments/i);
  const sellers = await fs.readFile('app/sellers/page.tsx', 'utf8');
  assert.match(sellers, /ValuationForm/);
  assert.match(sellers, /What you get/);
  assert.match(sellers, /Call ' \+ WEBSITE_PHONE_DISPLAY/);
  assert.doesNotMatch(sellers, /Talk with a selling specialist/);
});
