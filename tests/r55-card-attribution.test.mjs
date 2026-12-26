import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { listingCardAttribution, listingMlsNumber } from '../lib/listing-attribution.mjs';

test('listing card attribution uses the detail-page MLS number and omits the brokerage prefix', async () => {
  assert.equal(listingMlsNumber({ listingId: 'X13769148', id: 'KEY1' }), 'X13769148');
  assert.equal(listingMlsNumber({ listingId: '', id: 'KEY1' }), 'KEY1');
  assert.equal(listingCardAttribution({ listingId: 'X13769148', id: 'KEY1', listOfficeName: 'RE/MAX ICON REALTY' }), 'X13769148, RE/MAX ICON REALTY');
  assert.equal(listingCardAttribution({ id: 'KEY1', listOfficeName: 'Synthetic Brokerage' }), 'KEY1, Synthetic Brokerage');
  assert.equal(listingCardAttribution({ listOfficeName: 'Synthetic Brokerage' }), 'Synthetic Brokerage');

  const card = await fs.readFile('components/ListingCard.tsx', 'utf8');
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  const sold = await fs.readFile('components/SoldView.tsx', 'utf8');
  const nearby = await fs.readFile('components/SoldNearby.tsx', 'utf8');
  const facts = await fs.readFile('components/ListingFacts.tsx', 'utf8');
  const detail = await fs.readFile('app/listings/[key]/page.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');

  for (const source of [card, browser, sold, nearby]) {
    assert.match(source, /listingCardAttribution/);
    assert.doesNotMatch(source, /Listing brokerage:/);
  }
  assert.match(facts, /listing\.listingId \|\| listing\.id/);
  assert.match(facts, /Listing brokerage/);
  const detailView = await fs.readFile('components/ListingDetailView.tsx', 'utf8');
  assert.match(detailView, /ListingCard/);
  assert.match(facts, /Listing brokerage/);
  assert.match(css, /\.listing-card-broker \{[\s\S]*font-size: 12px;[\s\S]*color: #6f7a90;[\s\S]*text-overflow: ellipsis;/);
});
