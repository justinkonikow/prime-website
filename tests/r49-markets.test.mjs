import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { ASSET_CLASSES, MAJOR_MARKETS } from '../lib/community-markets.mjs';
import { areaHero } from '../lib/area-heroes.mjs';
import { ccCreditsFor, photoCredit } from '../lib/photo-credits.mjs';

const HOUSE = /area-byron|sellers-hero|asset-luxury|asset-new-development|asset-residential|Brucefield|Driftwood|Pinetree|HULS/i;

test('major markets use unique local landmark photos and live submarket links', async () => {
  assert.equal(MAJOR_MARKETS.length, 10);
  const images = MAJOR_MARKETS.map(market => market.image);
  assert.equal(new Set(images).size, 10);
  for (const market of MAJOR_MARKETS) {
    assert.doesNotMatch(market.image, HOUSE, market.name);
    await fs.access('public' + market.image);
    assert.ok(market.submarkets.length >= 4, market.name);
    for (const place of market.submarkets) {
      assert.equal(typeof place.href, 'string', market.name + ' ' + place.name);
      assert.match(place.href, /^\/[a-z0-9-/]+\/$/);
    }
  }
  const linked = MAJOR_MARKETS.flatMap(market => market.submarkets.map(place => place.href));
  assert.equal(linked.length, 114);
  assert.equal(new Set(linked).size, 114);
  for (const href of ['/london/byron/', '/middlesex-county/', '/st-thomas/', '/port-stanley/', '/oxford-county/', '/perth-county/', '/sarnia/', '/exeter/', '/lambton-shores/', '/grand-bend/', '/port-franks/', '/bayfield/', '/goderich/waterfront/', '/norfolk-county/', '/long-point/', '/long-point/living-in-long-point/', '/long-point/bb-ranch-estates/', '/chatham-kent/']) {
    assert.equal(linked.includes(href), true, href);
  }
  assert.equal(ASSET_CLASSES.some(item => item.name === 'Waterfront' && item.href === '/waterfront/' && item.image === '/images/areas/area-waterfront.jpg'), true);
  assert.equal(ASSET_CLASSES.some(item => item.name === 'Luxury & Estates' && item.href === '/luxury/'), true);
  assert.equal(ASSET_CLASSES.some(item => item.links?.some(link => link.href === '/estates/')), true);
  assert.equal(ASSET_CLASSES.some(item => item.links?.some(link => link.href === '/vacant-land/')), true);
});

test('community heroes use local landmarks and CC photos carry author and licence', async () => {
  const expected = {
    byron: '/images/communities/poi-byron-springbank.jpg',
    london: '/images/areas/area-london.jpg',
    'middlesex-county': '/images/communities/poi-byron-springbank.jpg',
    lucan: '/images/areas/area-london.jpg',
    'elgin-county': '/images/areas/area-port-stanley.jpg',
    'oxford-county': '/images/communities/poi-oxford-county.jpg',
    'perth-county': '/images/communities/poi-perth-county.jpg',
    sarnia: '/images/communities/poi-sarnia.jpg',
    exeter: '/images/communities/poi-south-huron.jpg',
    'huron-county': '/images/communities/poi-huron-county.jpg',
    bayfield: '/images/communities/poi-huron-county.jpg',
    'lambton-shores': '/images/areas/area-grand-bend.jpg',
    'norfolk-county': '/images/communities/poi-norfolk-long-point.jpg',
    'chatham-kent': '/images/communities/poi-chatham-kent.jpg',
  };
  for (const [key, src] of Object.entries(expected)) {
    assert.equal(areaHero(key, 'residential').src, src, key);
    assert.doesNotMatch(areaHero(key, 'residential').src, HOUSE, key);
  }
  assert.equal(areaHero('goderich', 'waterfront').src, '/images/communities/poi-huron-county.jpg');
  assert.equal(areaHero('lake-huron', 'waterfront').src, '/images/areas/area-waterfront.jpg');
  const credit = photoCredit('/images/communities/poi-byron-springbank.jpg');
  assert.equal(credit?.author, 'abdallahh');
  assert.equal(credit?.license, 'CC BY 2.0');
  assert.equal(photoCredit('/images/areas/area-london.jpg'), null);
  const credits = ccCreditsFor(MAJOR_MARKETS.map(market => market.image));
  assert.equal(credits.length, 7);
  const page = await fs.readFile('app/communities/page.tsx', 'utf8');
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  assert.match(page, /photo-attribution/);
  assert.match(pilot, /PhotoCredit/);
  assert.doesNotMatch(home.slice(home.indexOf('Popular areas'), home.indexOf('hc-pulse')), /Waterfront/);
  assert.match(home, /title: 'Waterfront'/);
  assert.match(home, /title: 'Luxury & Estates'/);
  const popular = chrome.slice(chrome.indexOf("['Popular areas'"), chrome.indexOf("['Property types'"));
  assert.doesNotMatch(popular, /Waterfront/);
  assert.match(chrome, /\['\/waterfront\/', 'Waterfront'\]/);
  assert.doesNotMatch(page + home + chrome, /\u2014/);
});
