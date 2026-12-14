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
  const slides = await fs.readFile('components/HeroSlides.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  const source = page + '\n' + slides;
  for (const name of images) {
    assert.match(source, new RegExp('/images/homepage/' + name.replace('.', '\\.')));
    await fs.access('public/images/homepage/' + name);
  }
  assert.match(page, /<h1>Real estate in London, Grand Bend and Southwestern Ontario<\/h1>/);
  assert.match(page, /Full-service brokerage/);
  assert.equal((page.match(/<h1/g) || []).length, 1);
  assert.match(page, /in-house media team/);
  assert.match(page, /Better pricing · Better marketing · Better negotiation · Better results/);
  assert.match(page, /The PRIME platform/);
  assert.match(page, /Every asset class\. Dedicated specialists\./);
  assert.match(page, /specialists who know your property class cold/);
  assert.match(slides, /asset-residential\.jpg/);
  assert.match(slides, /hero-glendon-twilight\.jpg/);
  assert.match(slides, /label: 'Luxury'/);
  assert.match(slides, /label: 'Farms & Land'/);
  assert.match(slides, /label: 'Commercial & Investments'/);
  assert.match(slides, /label: 'Recreational'/);
  assert.match(slides, /label: 'New Development'/);
  assert.doesNotMatch(slides, /asset-luxury\.jpg/);
  assert.match(page, /href: '\/listings\/'/);
  assert.match(page, /href: '\/recreational\/'/);
  assert.match(page, /href="\/waterfront\/"/);
  assert.match(page, /href: '\/farms\/'/);
  assert.match(page, /href: '\/commercial\/'/);
  assert.match(page, /href: '\/new-development\/'/);
  const notices = await fs.readFile('components/LegalFinePrint.tsx', 'utf8');
  const layout = await fs.readFile('app/layout.tsx', 'utf8');
  assert.match(layout, /LegalFinePrint/);
  assert.match(notices, /VOW_RELIABLE_NOTICE/);
  assert.match(notices, /VOW_BONA_FIDE_NOTICE/);
  assert.match(notices, /VOW_NOT_FULL_ACCESS_NOTICE/);
  assert.match(notices, /VOW_COPYRIGHT_NOTICE/);
  assert.doesNotMatch(page, /fetched live/);
  assert.doesNotMatch(page, /Real MLS/);
  assert.match(css, /brightness\(0\.63\)/);
  assert.match(css, /hero-crossfade 36s/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /animation: none/);
  assert.match(css, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /aspect-ratio: 3 \/ 2/);
  assert.match(css, /object-fit: cover/);
});
