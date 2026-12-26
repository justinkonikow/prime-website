import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { legacyRedirectRules, legacyTarget } from '../lib/legacy-redirects.mjs';
import { indexablePaths, robotsPolicy, sitePaths } from '../lib/public-routes.mjs';
import { listingAreaFallback } from '../lib/seo-catalog.mjs';
import { listingJsonLd, organizationJsonLd } from '../lib/structured-data.mjs';
import { rosterPeopleCount, AGENTS } from '../lib/roster.mjs';

test('every legacy public URL lands on a page or a redirect', async () => {
  const inventory = await fs.readFile('docs/legacy-url-inventory.txt', 'utf8');
  const pagesOnly = inventory.split('Sitemap index')[0];
  const urls = [...pagesOnly.matchAll(/^https:\/\/www\.primebrokerage\.ca(\/\S*)?$/gm)].map(match => match[1] || '/');
  assert.equal(urls.length, 84);
  const pages = new Set(sitePaths());
  pages.add('/sitemap.xml');
  const omitted = new Set(['/test', '/test-2', '/neighborhood/rancho-santa-fe']);
  for (const url of urls) {
    const target = legacyTarget(url);
    assert.ok(target, url);
    const bare = (target.path || '/').replace(/\/+$/, '') || '/';
    if (omitted.has(bare)) {
      assert.equal(target.status, 410, url);
      continue;
    }
    const location = (target.location || '').replace(/\/+$/, '') || '/';
    if (location === '/sitemap.xml') continue;
    if (listingAreaFallback(location)) continue;
    assert.ok(pages.has(location), url + ' -> ' + location);
    if (target.status === 301) assert.notEqual(location, bare);
  }
  assert.equal(legacyTarget('/agents/amanda-pittao').location, '/our-team');
  assert.equal(legacyTarget('/listings/42-scottsdale-street-london-on-n6p-1c7/').location, '/london/residential');
  assert.equal(legacyTarget('/tips-for-first-time-homebuyers').location, '/blog/tips-for-first-time-homebuyers');
  assert.equal(legacyTarget('/agents/alex-bejenaru').status, 200);
  assert.equal(legacyTarget('/agents/alex-bejenaru').location, '/agents/alex-bejenaru');
  assert.equal(legacyTarget('/contact-us').status, 200);
  const rules = legacyRedirectRules();
  assert.equal(rules.some(rule => rule.source === '/test' || rule.source === '/test/' || rule.source.includes('rancho')), false);
  assert.ok(rules.some(rule => rule.source === '/all-residential' && rule.destination.endsWith('/residential/')));
  assert.ok(rules.some(rule => rule.source === '/listings/:slug'));
});

test('public structured data is the brokerage, and listing schema stays off until approved', () => {
  const organization = organizationJsonLd();
  assert.ok(organization['@type'].includes('RealEstateAgent'));
  assert.equal(organization.email, 'info@primebrokerage.ca');
  assert.equal(listingJsonLd({ id: '1', address: '1 Main', price: 1, listOfficeName: 'PRIME Real Estate Brokerage', internetDisplay: true, addressDisplay: true }, {}), null);
  const approved = listingJsonLd({
    id: '1', address: '1 Main', price: 500000, listOfficeName: 'PRIME Real Estate Brokerage', internetDisplay: true, addressDisplay: true,
  }, { LISTING_DISPLAY_APPROVED: '1' });
  assert.equal(approved['@type'], 'RealEstateListing');
  assert.equal(listingJsonLd({
    id: '1', address: '1 Main', price: 500000, listOfficeName: 'Other Brokerage', internetDisplay: true, addressDisplay: true,
  }, { LISTING_DISPLAY_APPROVED: '1' }), null);
});

test('roster names 20 people and preview robots stay closed', () => {
  assert.equal(AGENTS.length, 19);
  assert.equal(rosterPeopleCount(), 20);
  assert.match(robotsPolicy({}).body, /Disallow: \//);
  assert.match(robotsPolicy({ PRIME_PUBLIC: '1' }).body, /Sitemap:/);
  assert.match(robotsPolicy({ PRIME_PUBLIC: '1' }).body, /Disallow: \/sold/);
  assert.equal(indexablePaths().includes('/sold'), false);
});
