import { allPages } from './seo-catalog.mjs';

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

export function rowMatchesQuery(row, term) {
  const value = String(term || '').trim().toLowerCase();
  if (!value) return true;
  const city = String(row && row.City || '');
  const region = String(row && row.CityRegion || '');
  const address = String(row && row.UnparsedAddress || '');
  const postal = String(row && row.PostalCode || '');
  const hay = (city + ' ' + region + ' ' + address + ' ' + postal).toLowerCase();
  if (hay.includes(value)) return true;
  const scope = communityScope(term);
  if (!scope) return false;
  if (scope.community) {
    return region.toLowerCase() === scope.community.toLowerCase()
      && (!scope.city || city.toLowerCase() === scope.city.toLowerCase());
  }
  return city.toLowerCase() === String(scope.city || scope.name).toLowerCase();
}

export function rowMatchesCity(row, cityName) {
  const value = String(cityName || '').trim();
  if (!value || value === 'All') return true;
  const city = String(row && row.City || '');
  const region = String(row && row.CityRegion || '');
  const scope = communityScope(value);
  if (scope && scope.community) {
    const namedCity = city.toLowerCase() === scope.name.toLowerCase();
    const regionOk = region.toLowerCase() === scope.community.toLowerCase() || namedCity;
    const cityOk = namedCity || !scope.city || city.toLowerCase() === scope.city.toLowerCase();
    return regionOk && cityOk;
  }
  const wanted = value.toLowerCase();
  return city.toLowerCase() === wanted || city.toLowerCase().startsWith(wanted + ' ');
}
