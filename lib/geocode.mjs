import { loadLocalIndex, lookupLocal } from './local-geocode.mjs';

const BLOCKED = new Set([
  'nominatim.openstreetmap.org',
  'maps.google.com',
  'maps.googleapis.com',
]);

export function geocoderAllowed(baseUrl) {
  let url;
  try { url = new URL(String(baseUrl || '')); }
  catch { return false; }
  if (url.protocol !== 'https:' || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  if (BLOCKED.has(host) || host.endsWith('.google.com') || host.endsWith('.googleapis.com')) return false;
  return true;
}

function rounded(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.round(number * 100000) / 100000;
}

async function geocodeRemote(address, baseUrl, fetchImpl) {
  if (!geocoderAllowed(baseUrl)) return null;
  if (typeof address !== 'string' || !address.trim() || address.length > 200) return null;
  const url = new URL('/search', baseUrl);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '1');
  url.searchParams.set('countrycodes', 'ca');
  url.searchParams.set('bounded', '1');
  url.searchParams.set('viewbox', '-95.2,56.9,-74.3,41.6');
  url.searchParams.set('q', address.trim());
  let response;
  try {
    response = await fetchImpl(url, {
      headers: { accept: 'application/json', 'user-agent': 'prime-website-geocoder' },
      cache: 'no-store',
      redirect: 'error',
    });
  } catch {
    return null;
  }
  if (!response || !response.ok) return null;
  let payload;
  try { payload = await response.json(); }
  catch { return null; }
  const row = Array.isArray(payload) ? payload[0] : null;
  const lat = rounded(row && row.lat);
  const lng = rounded(row && row.lon);
  if (lat == null || lng == null) return null;
  if (lat < 41.6 || lat > 56.9 || lng < -95.2 || lng > -74.3) return null;
  return { lat, lng };
}

export async function geocodeAddress(address, { baseUrl, fetchImpl = fetch, index } = {}) {
  if (baseUrl) return geocodeRemote(address, baseUrl, fetchImpl);
  return lookupLocal(address, index || loadLocalIndex());
}
