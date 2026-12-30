import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const cardImages = [
  'asset-residential.jpg',
  'asset-luxury.jpg',
  'asset-recreational.jpg',
  'asset-farms.jpg',
  'asset-commercial.jpg',
  'asset-new-development.jpg',
];

test('homepage hero and asset cards use the approved PRIME Media photos', async () => {
  const page = await fs.readFile('app/page.tsx', 'utf8');
  const slides = await fs.readFile('components/HeroSlides.tsx', 'utf8') + '\n' + await fs.readFile('lib/hero-slides.mjs', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  const source = page + '\n' + slides;
  for (const name of cardImages) {
    assert.match(source, new RegExp('/images/homepage/' + name.replace('.', '\\.')));
    await fs.access('public/images/homepage/' + name);
  }
  await fs.access('public/images/homepage/hero-glendon-twilight.jpg');
  assert.match(page, /<h1>Think real estate\. Think PRIME\.<\/h1>/);
  assert.match(page, /More than an agent\. More than a brokerage\./);
  assert.match(page, /The real estate platform for buyers, sellers, and investors across Southwestern Ontario/);
  assert.match(page, /Asset class specialists\./);
  assert.match(page, /Local area experts across Southwestern Ontario\./);
  assert.match(page, /PRIME partners wherever you are going\./);
  assert.match(page, /PRIME Real Estate \| More than a brokerage, a real estate platform/);
  assert.match(page, /partners worldwide/);
  assert.equal((page.match(/<h1/g) || []).length, 1);
  assert.match(page, /in-house media studio/);
  assert.match(page, /long-game relationships/);
  assert.match(page, /put people first/);
  assert.doesNotMatch(page, /Better pricing · Better marketing · Better negotiation · Better results/);
  assert.match(page, /The PRIME platform/);
  assert.match(page, /Every asset class\. Dedicated specialists\./);
  assert.match(page, /specialists dedicated to your property class/);
  assert.doesNotMatch(page, /specialists who know your property class cold/);
  assert.match(slides, /asset-residential\.jpg/);
  assert.match(slides, /asset-recreational\.jpg/);
  assert.match(slides, /area-byron\.jpg/);
  assert.match(slides, /poi-perth-county\.jpg/);
  assert.doesNotMatch(slides, /asset-farms\.jpg/);
  assert.doesNotMatch(slides, /asset-commercial\.jpg/);
  assert.match(slides, /label: 'Home'/);
  assert.match(slides, /label: 'Waterfront'/);
  assert.match(slides, /label: 'Byron'/);
  assert.match(slides, /label: 'Stratford'/);
  assert.doesNotMatch(slides, /label: 'Farm'/);
  assert.doesNotMatch(slides, /label: 'Commercial'/);
  assert.doesNotMatch(slides, /asset-luxury\.jpg/);
  assert.doesNotMatch(slides, /hero-glendon-twilight\.jpg/);
  assert.match(page, /href: '\/listings\/'/);
  assert.match(page, /href: '\/recreational\/'/);
  assert.match(page, /href: '\/waterfront\/'/);
  assert.match(page, /Luxury & Estates/);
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
  assert.match(css, /brightness\(1\)/);
  assert.match(css, /hero-crossfade 24s/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /animation: none/);
  assert.match(css, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /aspect-ratio: 3 \/ 2/);
  assert.match(css, /object-fit: cover/);
});
