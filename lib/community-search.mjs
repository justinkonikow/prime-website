import { allPages } from './seo-catalog.mjs';
import { knownPlace, normalizeListingSearch, rowMatchesPlace } from './listing-search.mjs';

let cached = null;

function scopes() {
  if (cached) return cached;
  const map = new Map();
  for (const page of allPages()) {
    if (page.pageTemplate !== 'community_hub' || !page.communityName) continue;
    const name = String(page.communityName).trim();
    const key = name.toLowerCase();
    if (!name || map.has(key)) continue;
    const parent = String(page.containedIn || '').trim();
    const nested = parent && parent.toLowerCase() !== key;
    map.set(key, { name, city: nested ? parent : name, community: nested ? name : '' });
  }
  cached = [...map.values()];
  return cached;
}

export function communityScope(term) {
  const key = String(term || '').trim().toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ');
  if (!key) return null;
  return scopes().find(scope => scope.name.toLowerCase() === key) || null;
}

export function readablePlace(value) {
  const raw = String(value || '').replace(/[\r\n]/g, ' ').trim();
  if (!raw) return '';
  const scope = communityScope(raw);
  if (scope) return scope.name;
  return raw.split(/[-_\s]+/).filter(Boolean).map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()).join(' ');
}

export function scopeClause(scope, quote) {
  if (!scope) return '';
  if (scope.community && scope.city) {
    return "(City eq '" + quote(scope.city) + "' and CityRegion eq '" + quote(scope.community) + "')";
  }
  if (scope.community) return "CityRegion eq '" + quote(scope.community) + "'";
  const safe = quote(scope.city || scope.name);
  return "(City eq '" + safe + "' or startswith(City,'" + safe + " '))";
}

const STREET_SUFFIX = /^(st|street|ave|avenue|rd|road|dr|drive|cres|crescent|ct|court|ln|lane|blvd|way|pl|place|pkwy|cir|circle)$/i;

export function foldPlace(value) {
  return String(value || '').toLowerCase().replace(/[.'’]/g, '').replace(/\bsaint\b/g, 'st').replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
}

export function saintNameVariants(value) {
  const folded = foldPlace(value);
  if (folded === 'st marys') return ['St. Marys', 'St Marys'];
  if (folded === 'st thomas') return ['St. Thomas', 'St Thomas'];
  if (folded === 'st catharines') return ['St. Catharines', 'St Catharines'];
  const cleaned = String(value || '').trim().replace(/\s+/g, ' ');
  return cleaned ? [cleaned] : [];
}

export function searchTokens(term) {
  const parts = String(term || '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const tokens = [];
  for (let index = 0; index < parts.length; index += 1) {
    const bare = parts[index].replace(/\./g, '');
    const next = parts[index + 1] ? parts[index + 1].replace(/\./g, '') : '';
    if (/^st$/i.test(bare) && /^(marys|thomas)$/i.test(next)) {
      tokens.push(next.toLowerCase() === 'marys' ? 'St. Marys' : 'St. Thomas');
      index += 1;
      continue;
    }
    tokens.push(parts[index].replace(/\.$/, ''));
  }
  const meaningful = tokens.filter(token => !STREET_SUFFIX.test(token.replace(/\./g, '')) || tokens.length === 1);
  return meaningful.length ? meaningful : tokens;
}

export function rowMatchesQuery(row, term) {
  const raw = String(term || '').trim();
  if (!raw) return true;
  const normalized = normalizeListingSearch(raw).query || raw;
  const value = normalized.toLowerCase();
  const listingKey = String(row && row.ListingKey || '');
  const listingId = String(row && row.ListingId || '');
  if (listingKey && (listingKey.toLowerCase() === raw.toLowerCase() || listingKey.toLowerCase() === value)) return true;
  if (listingId && (listingId.toLowerCase() === raw.toLowerCase() || listingId.toLowerCase() === value)) return true;
  const city = String(row && row.City || '');
  const region = String(row && row.CityRegion || '');
  const address = String(row && row.UnparsedAddress || '');
  const postal = String(row && row.PostalCode || '');
  const streetNumber = String(row && row.StreetNumber || '');
  const streetName = String(row && row.StreetName || '');
  const hay = foldPlace([address, streetNumber, streetName, city, region, postal, listingKey].join(' '));
  const place = knownPlace(normalized);
  if (place) return rowMatchesPlace(row, place);
  const needle = foldPlace(normalized);
  if (needle && hay.includes(needle)) return true;
  const tokens = searchTokens(normalized);
  if (tokens.length > 1 && tokens.every(token => hay.includes(foldPlace(token)))) return true;
  const scope = communityScope(normalized);
  if (!scope) return false;
  if (scope.community) {
    return region.toLowerCase() === scope.community.toLowerCase()
      && (!scope.city || city.toLowerCase() === scope.city.toLowerCase());
  }
  return city.toLowerCase() === String(scope.city || scope.name).toLowerCase();
}

export function rowMatchesCity(row, cityName) {
  const value = String(cityName || '').trim();
  if (!value || value === 'All' || value === 'All Ontario') return true;
  const city = String(row && row.City || '');
  const region = String(row && row.CityRegion || '');
  const scope = communityScope(value);
  if (scope && scope.community) {
    const namedCity = city.toLowerCase() === scope.name.toLowerCase();
    const regionOk = region.toLowerCase() === scope.community.toLowerCase() || namedCity;
    const cityOk = namedCity || !scope.city || city.toLowerCase() === scope.city.toLowerCase();
    return regionOk && cityOk;
  }
  const place = knownPlace(value);
  if (place) return rowMatchesPlace(row, place);
  const wanted = foldPlace(value);
  const cityKey = foldPlace(city);
  return cityKey === wanted || cityKey.startsWith(wanted + ' ');
}
