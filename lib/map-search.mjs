import { isExpiredRecord } from './public-display.mjs';

export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const MAP_ATTRIBUTION = 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap';

export function mapStyleAllowed(url) {
  let parsed;
  try { parsed = new URL(String(url || '')); }
  catch { return false; }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (host.includes('google') || host.endsWith('.googleapis.com')) return false;
  return true;
}

export function activeMapStyle(env = {}) {
  const configured = env.NEXT_PUBLIC_MAP_STYLE_URL || env.MAP_STYLE_URL;
  if (typeof configured === 'string' && mapStyleAllowed(configured)) return configured;
  return MAP_STYLE_URL;
}

export function mapPins(listings) {
  const pins = [];
  for (const listing of Array.isArray(listings) ? listings : []) {
    if (!listing || !listing.address || !listing.listOfficeName || isExpiredRecord(listing)) continue;
    const lat = Number(listing.lat);
    const lng = Number(listing.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
    pins.push({
      id: String(listing.id),
      lat,
      lng,
      listOfficeName: String(listing.listOfficeName),
    });
  }
  return pins;
}

function inside(pin, bounds) {
  return pin.lng >= bounds.west && pin.lng <= bounds.east && pin.lat >= bounds.south && pin.lat <= bounds.north;
}

export function listingsInView(listings, bounds) {
  const rows = Array.isArray(listings) ? listings : [];
  if (!bounds) return rows.slice();
  const visible = new Set(mapPins(rows).filter(pin => inside(pin, bounds)).map(pin => pin.id));
  return rows.filter(listing => {
    if (isExpiredRecord(listing)) return false;
    const pin = mapPins([listing])[0];
    if (!pin) return true;
    return visible.has(String(listing.id));
  });
}

export function clusterPins(pins, zoom) {
  const cell = 360 / (2 ** Math.max(0, Math.min(22, Number(zoom) || 0)));
  const groups = new Map();
  for (const pin of pins) {
    const key = Math.floor(pin.lng / cell) + ':' + Math.floor(pin.lat / cell);
    const group = groups.get(key) || [];
    group.push(pin);
    groups.set(key, group);
  }
  return [...groups.values()].map(group => ({
    ids: group.map(pin => pin.id),
    count: group.length,
    lat: group.reduce((sum, pin) => sum + pin.lat, 0) / group.length,
    lng: group.reduce((sum, pin) => sum + pin.lng, 0) / group.length,
  }));
}
