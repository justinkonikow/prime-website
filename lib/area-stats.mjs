import { searchActiveResidential } from './active-listings.mjs';

export async function activeAreaSnapshot(searches, options = {}) {
  const listings = [];
  const seen = new Set();
  let count = 0;
  let capped = false;
  for (const input of searches) {
    const result = await searchActiveResidential({ ...input, asset: 'residential', transaction: 'sale' }, options);
    if (!result.available) {
      return { available: false, live: false, count: null, capped: false, listings: [], reason: result.reason || 'unavailable' };
    }
    count += result.count;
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
    capped,
    listings,
    reason: count ? 'ok' : 'empty',
  };
}
