import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const images = [
  'hero-glendon-twilight.jpg',
  'asset-residential.jpg',
  'asset-luxury.jpg',
  'asset-recreational.jpg',
  'asset-farms.jpg',
  'asset-commercial.jpg',
  'asset-new-development.jpg',
];

test('homepage hero and asset cards use the approved PRIME Media photos', async () => {
  const page = await fs.readFile('app/page.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  for (const name of images) {
    assert.match(page, new RegExp('/images/homepage/' + name.replace('.', '\\.')));
    await fs.access('public/images/homepage/' + name);
  }
  assert.match(page, /<h1>Southwestern Ontario\. Every property class\.<\/h1>/);
  assert.doesNotMatch(page, /<h1>[^<]*(Residential|Luxury|Recreational|Farms|Commercial|New Development)/);
  assert.match(page, /href: '\/listings\/'/);
  assert.match(page, /href: '\/waterfront\/'/);
  assert.match(page, /href: '\/farms\/'/);
  assert.match(page, /href: '\/commercial\/'/);
  assert.match(page, /href: '\/new-development\/'/);
  assert.match(page, /VOW_RELIABLE_NOTICE/);
  assert.match(page, /VOW_BONA_FIDE_NOTICE/);
  assert.match(page, /VOW_NOT_FULL_ACCESS_NOTICE/);
  assert.match(page, /VOW_COPYRIGHT_NOTICE/);
  assert.doesNotMatch(page, /fetched live/);
  assert.doesNotMatch(page, /Real MLS/);
  assert.match(css, /brightness\(0\.63\)/);
  assert.match(css, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /aspect-ratio: 3 \/ 2/);
  assert.match(css, /object-fit: cover/);
});
