import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SoldPreviewGrid } from '../lib/sold-gate.mjs';
import { syntheticDetailListing, SYNTHETIC_HISTORY, SYNTHETIC_SCHOOLS } from '../lib/synthetic-listing.mjs';

test('Wave 9 listing detail keeps HouseSigma sections and synthetic history', async () => {
  const detail = await fs.readFile('components/ListingDetailView.tsx', 'utf8');
  const tabs = await fs.readFile('components/ListingJumpTabs.tsx', 'utf8');
  const facts = await fs.readFile('components/ListingFacts.tsx', 'utf8');
  const listing = syntheticDetailListing();
  assert.match(detail, /listing-stage-media/);
  assert.match(detail, /listing-detail-aside/);
  assert.match(detail, /part="history"/);
  assert.match(detail, /part="schools"/);
  assert.match(detail, /id="comparables"/);
  assert.match(detail, /ListingMobileBar/);
  assert.match(tabs, /\['history', 'History'\]/);
  assert.match(tabs, /\['schools', 'Schools'\]/);
  assert.match(tabs, /\['comparables', 'Comparables'\]/);
  assert.match(tabs, /\['map-neighbourhood', 'Map'\]/);
  assert.match(facts, /data-price-history="true"/);
  assert.match(facts, /data-schools="true"/);
  assert.equal(listing.priceHistory, SYNTHETIC_HISTORY);
  assert.equal(listing.schools, SYNTHETIC_SCHOOLS);
  assert.match(listing.publicRemarks, /synthetic fixture/);
  assert.doesNotMatch(detail, /\u2014|\u2013/);
});

test('Wave 9 sold search preview stays locked and priceless', async () => {
  const sold = await fs.readFile('app/sold/page.tsx', 'utf8');
  const html = renderToStaticMarkup(createElement(SoldPreviewGrid));
  assert.match(sold, /SoldPreviewGrid/);
  assert.match(sold, /MemberSoldSignIn/);
  assert.match(html, /data-sold-preview="locked"/);
  assert.match(html, /Sold price locked/);
  assert.doesNotMatch(html, /\$[0-9]/);
  assert.doesNotMatch(html, /\u2014|\u2013/);
  assert.match(html, /area-london\.jpg/);
  assert.doesNotMatch(html, /Brucefield|Driftwood|Pinetree|HULS/);
});

test('Wave 9 map hover and neighbourhood heroes stay on the shared templates', async () => {
  const map = await fs.readFile('components/MapCanvas.tsx', 'utf8');
  const area = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  const submarket = await fs.readFile('components/SubmarketPage.tsx', 'utf8');
  const byron = await fs.readFile('components/pilots/byron.tsx', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');
  assert.match(map, /mouseenter/);
  assert.match(area, /data-poi-hero="true"/);
  assert.match(submarket, /data-poi-hero="true"/);
  assert.match(byron, /areaHero\('byron'\)/);
  assert.doesNotMatch(byron, /Villagewalk/);
  assert.match(preflight, /assertWave9/);
  assert.match(preflight, /Sold price locked/);
});
