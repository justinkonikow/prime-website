import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { activeListingQuery } from '../lib/active-listings.mjs';
import { cardMatchesExtraFilters, extraFilterClauses, soldSearchHref } from '../lib/listing-filters.mjs';
import { preflightSearch } from '../lib/preflight-fixtures.mjs';
import { readFavouriteIds, toggleFavouriteId, writeFavouriteIds } from '../lib/saved-homes.mjs';

test('expanded search filters stay in the active query and fixture results', () => {
  const filter = activeListingQuery({
    city: 'London',
    subtype: 'detached',
    dom: '7',
    minSqft: '1500',
    parking: '2',
    basement: 'finished',
  }).get('$filter');
  assert.match(filter, /PropertySubType eq 'Detached'/);
  assert.match(filter, /DaysOnMarket le 7/);
  assert.match(filter, /BuildingAreaTotal ge 1500/);
  assert.match(filter, /ParkingTotal ge 2 or GarageSpaces ge 2/);
  assert.match(filter, /contains\(Basement,'Finished'\)/);
  assert.doesNotMatch(filter, /tolower\(/);
  assert.ok(filter.length < 800);

  const open = preflightSearch({ city: 'London', openHouses: '1' });
  assert.deepEqual(open.listings.map(row => row.id), ['SYNTHLONDON1']);
  const finished = preflightSearch({ city: 'London', basement: 'walkout' });
  assert.deepEqual(finished.listings.map(row => row.id), ['SYNTHLONDON2']);
  assert.equal(cardMatchesExtraFilters({ daysOnMarket: 12, buildingAreaTotal: 1800, parkingTotal: 2, basement: 'Finished', propertySubType: 'Detached' }, { dom: '14', minSqft: '1500', parking: '2', basement: 'finished', subtype: 'detached' }), true);
  assert.equal(soldSearchHref({ city: 'London', q: 'Byron' }), '/sold/?city=London&q=Byron');
  assert.deepEqual(extraFilterClauses({ dom: '30' }), ['DaysOnMarket ge 30']);
});

test('listing cards, area boards, and featured tabs use the wave 2 controls', async () => {
  const card = await fs.readFile('components/ListingCard.tsx', 'utf8');
  const board = await fs.readFile('components/AreaBoard.tsx', 'utf8');
  const featured = await fs.readFile('app/featured-listings/page.tsx', 'utf8');
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  const actions = await fs.readFile('components/ListingActions.tsx', 'utf8');
  assert.match(card, /Save home/);
  assert.match(card, /prime-favourites|toggleFavouriteId/);
  assert.match(card, /For Sale/);
  assert.match(card, /listingCardAttribution/);
  assert.doesNotMatch(card, /Listing brokerage:/);
  assert.match(board, /ListingCard/);
  assert.match(board, /MapCanvas/);
  assert.match(board, /useState<'list' \| 'map'>\('map'\)/);
  assert.match(board, /priceLabel|mapPins/);
  assert.match(board, /Open in Full Map Search/);
  assert.match(featured, /Luxury & Estates/);
  assert.match(featured, /Farms & Rural/);
  assert.match(featured, /primeOnly: true/);
  assert.match(browser, /Open Houses Only/);
  assert.match(browser, /Reset all/);
  assert.match(browser, /Largest Sqft/);
  assert.match(actions, /day-strip/);
  const store = {
    data: {},
    getItem(key) { return this.data[key] || null; },
    setItem(key, value) { this.data[key] = value; },
  };
  writeFavouriteIds(['SYNTHLONDON1'], store);
  assert.equal(toggleFavouriteId('SYNTHLONDON1', store), false);
  assert.deepEqual(readFavouriteIds(store), []);
});
