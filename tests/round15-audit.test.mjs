import test from 'node:test';
import assert from 'node:assert/strict';
import { allPages } from '../lib/seo-catalog.mjs';
import { listingTypeFor } from '../lib/listing-type.mjs';
import { areaHero, heroCategory, imageCategory } from '../lib/area-heroes.mjs';
import { cardsForPage } from '../lib/area-board.mjs';

function expectedCategory(type) {
  if (type === 'commercial') return 'commercial';
  if (type === 'waterfront') return 'waterfront';
  if (type === 'land') return 'land';
  return 'residential';
}

test('each area page image matches the page type', () => {
  const pages = allPages().filter(page => page.pageTemplate === 'community_hub' || page.pageTemplate === 'community_asset' || page.path === '/waterfront/');
  assert.ok(pages.length > 10);
  for (const page of pages) {
    const type = listingTypeFor(page.path, page.assetClass);
    const category = expectedCategory(type);
    assert.equal(imageCategory(type), category, page.path);
    const hero = areaHero(page.community || page.path, type);
    if (category === 'commercial' || category === 'land') {
      assert.equal(heroCategory(hero), category, page.path + ' ' + hero.src);
    } else if (category === 'waterfront') {
      assert.equal(heroCategory(hero), 'waterfront', page.path + ' ' + hero.src);
    } else {
      assert.notEqual(hero.src, '/images/homepage/asset-commercial.jpg', page.path);
      assert.notEqual(hero.src, '/images/homepage/asset-farms.jpg', page.path);
    }
  }
  const london = areaHero('london', 'residential');
  assert.equal(london.src, '/images/areas/area-london.jpg');
  assert.equal(heroCategory(london), 'residential');
  assert.equal(areaHero('byron', 'residential').src, '/images/communities/poi-byron-springbank.jpg');
  assert.equal(areaHero('grand-bend', 'residential').src, '/images/areas/area-grand-bend.jpg');
  assert.equal(areaHero('port-stanley', 'residential').src, '/images/areas/area-port-stanley.jpg');
  assert.equal(areaHero('long-point', 'residential').src, '/images/communities/poi-norfolk-long-point.jpg');
  assert.equal(areaHero('oxford-county', 'residential').src, '/images/communities/poi-oxford-county.jpg');
  assert.equal(areaHero('exeter', 'residential').src, '/images/communities/poi-south-huron.jpg');
  assert.equal(areaHero('huron-county', 'residential').src, '/images/communities/poi-huron-county.jpg');
  assert.equal(areaHero('sarnia', 'residential').src, '/images/communities/poi-sarnia.jpg');
  assert.notEqual(areaHero('byron', 'residential').src, '/images/areas/area-byron.jpg');
  assert.equal(heroCategory(areaHero('london', 'commercial')), 'commercial');
  assert.equal(heroCategory(areaHero('port-stanley', 'commercial')), 'commercial');
  assert.equal(heroCategory(areaHero('goderich', 'waterfront')), 'waterfront');
  assert.equal(heroCategory(areaHero('huron-farms', 'land')), 'land');
  assert.notEqual(areaHero('long-point', 'land').src, '/images/areas/area-port-stanley.jpg');
});

test('a residential board drops a commercial fixture and leads with a home', () => {
  const rows = [
    { id: 'SYNTH-C', propertyType: 'Commercial', city: 'Synthetic City', listOfficeName: 'Synthetic Brokerage' },
    { id: 'SYNTH-R', propertyType: 'Residential Freehold', city: 'Synthetic City', listOfficeName: 'Synthetic Brokerage' },
    { id: 'SYNTH-L', propertyType: 'Land', city: 'Synthetic City', listOfficeName: 'Synthetic Brokerage' },
  ];
  const homes = cardsForPage('residential', rows);
  assert.deepEqual(homes.map(row => row.id), ['SYNTH-R']);
  assert.equal(homes[0].propertyType.startsWith('Residential'), true);
  const shore = cardsForPage('waterfront', rows);
  assert.deepEqual(shore.map(row => row.id), ['SYNTH-R']);
  const commercial = cardsForPage('commercial', rows);
  assert.deepEqual(commercial.map(row => row.id), ['SYNTH-C']);
});
