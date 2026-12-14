import { allPages } from './seo-catalog.mjs';
import { aggregateMatchCount } from './active-listings.mjs';

const REDIRECTS = new Set(['/grand-bend/residential/', '/bayfield/residential/']);
const KINDS = { residential: 'residential', commercial: 'commercial', 'vacant-land': 'farm' };

function scopeFor(page) {
  const known = {
    'grand-bend': { city: 'Lambton Shores', community: 'Grand Bend' },
    bayfield: { city: 'Bluewater', community: 'Bayfield' },
    exeter: { city: 'South Huron', community: 'Exeter' },
    'port-franks': { city: 'Lambton Shores', community: 'Port Franks' },
  };
  if (known[page.community]) return known[page.community];
  const city = page.containedIn && page.communityName && page.containedIn !== page.communityName
    ? page.containedIn
    : page.communityName;
  if (!city || !/^[A-Za-z][A-Za-z .'-]{0,40}$/.test(city)) return null;
  const scope = { city, cityPrefix: true };
  if (page.containedIn && page.communityName && page.containedIn !== page.communityName && /^[A-Za-z][A-Za-z .'-]{0,40}$/.test(page.communityName))
    scope.community = page.communityName;
  return scope;
}

let cached = null;
let cachedAt = 0;

export async function qualifiedAssetPaths({ env = process.env, fetchImpl = fetch, now = Date.now, min = 3 } = {}) {
  if (cached && now() - cachedAt < 15 * 60 * 1000) return cached;
  const pages = allPages().filter(page => page.pageTemplate === 'community_asset' && !REDIRECTS.has(page.path) && KINDS[page.assetClass]);
  const paths = [];
  const queue = pages.slice();
  async function worker() {
    for (;;) {
      const page = queue.shift();
      if (!page) return;
      const scope = scopeFor(page);
      if (!scope) continue;
      const count = await aggregateMatchCount(KINDS[page.assetClass], scope, { env, fetchImpl });
      if (Number.isSafeInteger(count) && count >= min) paths.push(page.path);
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  paths.sort();
  cached = paths;
  cachedAt = now();
  return paths;
}

export function resetQualifiedAssetCache() {
  cached = null;
  cachedAt = 0;
}
