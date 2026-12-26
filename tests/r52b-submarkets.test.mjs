import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { MAJOR_MARKETS } from '../lib/community-markets.mjs';
import { lookupRedirect, sitemapEntries } from '../lib/seo-catalog.mjs';
import { indexablePaths, sitePaths } from '../lib/public-routes.mjs';
import {
  allSubmarkets,
  excludedVideoIds,
  newSubmarketPages,
  submarketPage,
  verifiedVideoIds,
  videosForPath,
} from '../lib/submarkets.mjs';

const HOUSE = /Brucefield|Driftwood|Pinetree|HULS|mls/i;

test('all 114 submarkets are linked and the 90 new pages have unique local copy', async () => {
  const places = allSubmarkets();
  assert.equal(places.length, 114);
  assert.equal(new Set(places.map(place => place.href)).size, 114);
  for (const market of MAJOR_MARKETS) {
    assert.equal(market.submarkets.every(place => place.href), true, market.name);
  }
  const pages = newSubmarketPages();
  assert.equal(pages.length, 90);
  const titles = new Set();
  const descriptions = new Set();
  for (const place of pages) {
    const page = submarketPage(place.href);
    assert.ok(page, place.href);
    assert.equal(page.title, 'Living in ' + place.name + ', Ontario | Homes, Neighbourhood Guide & Local Experts | PRIME Real Estate');
    assert.ok(page.description.length > 80, place.href);
    assert.equal(titles.has(page.title), false, page.title);
    assert.equal(descriptions.has(page.description), false, page.href);
    titles.add(page.title);
    descriptions.add(page.description);
    assert.match(page.copy.location, new RegExp(place.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.ok(page.copy.housing && page.copy.lifestyle && page.copy.buyers && page.copy.sellers);
    assert.doesNotMatch(page.image, HOUSE, place.href);
    await fs.access('public' + page.image);
    assert.equal(sitemapEntries('communities').includes(place.href), true, place.href);
    assert.equal(sitePaths().includes(place.href.replace(/\/+$/, '')), true, place.href);
    assert.equal(indexablePaths().includes(place.href.replace(/\/+$/, '')), true, place.href);
  }
  for (const href of ['/london/byron/', '/grand-bend/', '/bayfield/', '/goderich/waterfront/', '/woodstock/', '/chatham/', '/goderich/', '/kilworth/', '/london/lambeth/']) {
    assert.equal(places.some(place => place.href === href), true, href);
  }
  assert.equal(lookupRedirect('/communities/woodstock'), '/woodstock/');
  assert.equal(lookupRedirect('/communities/chatham'), '/chatham/');
  assert.equal(lookupRedirect('/woodstock/'), null);
  assert.equal(lookupRedirect('/chatham/'), null);
});

test('only the 46 verified tour videos are wired, with click-to-play markup', async () => {
  const ids = verifiedVideoIds();
  assert.equal(ids.length, 46);
  const excluded = excludedVideoIds();
  assert.equal(excluded.length, 7);
  for (const id of excluded) assert.equal(ids.includes(id), false, id);
  const used = new Set(allSubmarkets().flatMap(place => videosForPath(place.href).map(video => video.videoId)));
  for (const id of ids) assert.equal(used.has(id), true, id);
  for (const id of used) assert.equal(ids.includes(id), true, id);
  assert.ok(videosForPath('/london/').length >= 1);
  assert.ok(videosForPath('/kilworth/').length >= 1);
  assert.equal(videosForPath('/ilderton/').length, 0);
  const player = await fs.readFile('components/NeighbourhoodVideos.tsx', 'utf8');
  const page = await fs.readFile('components/SubmarketPage.tsx', 'utf8');
  const communities = await fs.readFile('app/communities/page.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  assert.match(player, /https:\/\/i\.ytimg\.com\/vi\//);
  assert.match(player, /https:\/\/www\.youtube-nocookie\.com\/embed\//);
  assert.match(player, /Watch on YouTube ->/);
  assert.match(player, /target="_blank"/);
  assert.match(player, /rel="noopener noreferrer"/);
  assert.match(page, /VideoObject/);
  assert.match(page, /BreadcrumbList|breadcrumbJsonLd/);
  assert.match(page, /SpecialistInquiry/);
  assert.match(page, /sourcePage=\{page\.path\}/);
  assert.doesNotMatch(communities, /<span>\{place\.name\}<\/span>/);
  assert.match(css, /\.endorsement-logo\.is-light \{[\s\S]*width: fit-content/);
  assert.match(css, /padding: 6px 12px/);
  assert.match(css, /border-radius: 6px/);
  const sources = player + page + communities + await fs.readFile('lib/submarket-copy.mjs', 'utf8') + await fs.readFile('lib/submarkets.mjs', 'utf8');
  assert.doesNotMatch(sources, /\u2014|\u2013/);
  for (const id of excluded) assert.equal(sources.includes(id), false, id);
});
