import { searchActiveClass, searchActiveResidential } from './active-listings.mjs';

export const HURON_FARM_CITIES = [
  'Ashfield',
  'Bluewater',
  'Central Huron',
  'Goderich',
  'Howick',
  'Huron East',
  'Morris',
  'North Huron',
  'South Huron',
];

export async function activeAreaSnapshot(searches, options = {}) {
  const listings = [];
  const seen = new Set();
  let count = 0;
  let feedMatchCount = 0;
  let feedKnown = true;
  let capped = false;
  for (const input of searches) {
    const result = await searchActiveResidential({ ...input, asset: 'residential', transaction: 'sale' }, options);
    if (!result.available) {
      return { available: false, live: false, count: null, feedMatchCount: null, capped: false, listings: [], reason: result.reason || 'unavailable' };
    }
    count += result.count;
    if (!Number.isSafeInteger(result.feedMatchCount)) feedKnown = false;
    else feedMatchCount += result.feedMatchCount;
    capped = capped || result.capped;
    for (const row of result.listings) {
      if (seen.has(row.id) || listings.length >= 6) continue;
      seen.add(row.id);
      listings.push(row);
    }
  }
  return {
    available: true,
    live: count > 0,
    count,
    feedMatchCount: feedKnown ? feedMatchCount : null,
    capped,
    listings,
    reason: count ? 'ok' : 'empty',
  };
}

export async function activeClassSnapshot(kind, input = {}, options = {}) {
  const result = await searchActiveClass(kind, input, options);
  if (!result.available || result.count < 1) {
    return { available: Boolean(result.available), count: 0, feedMatchCount: result.feedMatchCount ?? null, capped: false, listings: [] };
  }
  return {
    available: true,
    count: result.count,
    feedMatchCount: result.feedMatchCount ?? null,
    capped: result.capped,
    listings: result.listings.slice(0, 6),
  };
}
