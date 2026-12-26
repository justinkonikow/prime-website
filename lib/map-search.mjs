import { isExpiredRecord } from './public-display.mjs';
import { formatPricePill } from './ontario-coordinates.mjs';

export const MAP_TILE_PATH = '/api/map/tiles/';
export const MAP_ATTRIBUTION = '© OpenStreetMap contributors';
export const MAP_BOUNDS = { west: -83.15, south: 42.15, east: -80.05, north: 44.05 };
export const MAP_MAX_ZOOM = 14;
export const LONDON_HOME_VIEW = { lng: -81.25, lat: 42.98, zoom: 9 };

export function readSavedMapView(input = {}) {
  const lat = Number(input.mapLat);
  const lng = Number(input.mapLng);
  const zoom = Number(input.mapZoom);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(zoom)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180 || zoom < 1 || zoom > MAP_MAX_ZOOM) return null;
  return { lat, lng, zoom };
}

export function buyerMapState(input = {}) {
  const view = input.view === 'map' ? 'map' : 'list';
  const filters = {};
  for (const key of ['q', 'city', 'asset', 'transaction', 'minPrice', 'maxPrice', 'beds', 'baths', 'north', 'south', 'east', 'west', 'minLat', 'maxLat', 'minLng', 'maxLng', 'bounds']) {
    if (input[key]) filters[key] = String(input[key]);
  }
  return {
    view,
    filters,
    viewport: readSavedMapView(input),
    previewId: input.previewId ? String(input.previewId) : null,
  };
}

export function closeMapPreview(state) {
  return { ...state, previewId: null };
}

export function switchMapView(state, view) {
  return { ...state, view: view === 'map' ? 'map' : 'list', previewId: view === 'map' ? state.previewId : null };
}

const LAYERS = [
  { id: 'background', type: 'background', paint: { 'background-color': '#efeae2' } },
  { id: 'earth', type: 'fill', source: 'protomaps', 'source-layer': 'earth', paint: { 'fill-color': '#f4f1ea' } },
  { id: 'landcover', type: 'fill', source: 'protomaps', 'source-layer': 'landcover', paint: { 'fill-color': '#d9e7c9', 'fill-opacity': 0.7 } },
  { id: 'landuse', type: 'fill', source: 'protomaps', 'source-layer': 'landuse', paint: { 'fill-color': '#e4e0d6', 'fill-opacity': 0.5 } },
  { id: 'water', type: 'fill', source: 'protomaps', 'source-layer': 'water', paint: { 'fill-color': '#b9d4e6' } },
  {
    id: 'roads-case',
    type: 'line',
    source: 'protomaps',
    'source-layer': 'roads',
    paint: { 'line-color': '#d0cdc6', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.4, 14, 7] },
  },
  {
    id: 'roads',
    type: 'line',
    source: 'protomaps',
    'source-layer': 'roads',
    paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.2, 14, 5] },
  },
  { id: 'buildings', type: 'fill', source: 'protomaps', 'source-layer': 'buildings', minzoom: 13, paint: { 'fill-color': '#e3ddd2', 'fill-opacity': 0.9 } },
  {
    id: 'places',
    type: 'symbol',
    source: 'protomaps',
    'source-layer': 'places',
    layout: {
      'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
      'text-font': ['Noto Sans Regular'],
      'text-size': 12,
    },
    paint: { 'text-color': '#243044', 'text-halo-color': '#f4f1ea', 'text-halo-width': 1.2 },
  },
];

export function mapStyleAllowed(url) {
  let parsed;
  try { parsed = new URL(String(url || '')); }
  catch { return false; }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (host.includes('google') || host.endsWith('.googleapis.com') || host.endsWith('openfreemap.org')) return false;
  return true;
}

export function selfHostedStyle(origin = '') {
  const root = String(origin || '').replace(/\/$/, '');
  return {
    version: 8,
    name: 'PRIME map',
    glyphs: 'https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf',
    sprite: 'https://protomaps.github.io/basemaps-assets/sprites/v4/light',
    sources: {
      protomaps: {
        type: 'vector',
        url: `pmtiles://${root}${MAP_TILE_PATH}`,
        attribution: MAP_ATTRIBUTION,
        minzoom: 0,
        maxzoom: MAP_MAX_ZOOM,
      },
    },
    layers: LAYERS,
  };
}

export function activeMapStyle(env = {}) {
  return selfHostedStyle(env.MAP_ORIGIN || '');
}

export function rasterFallbackStyle() {
  return {
    version: 8,
    name: 'PRIME fallback map',
    glyphs: 'https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf',
    sources: {
      fallback: {
        type: 'raster',
        tiles: ['https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png'],
        tileSize: 256,
        attribution: MAP_ATTRIBUTION,
        maxzoom: MAP_MAX_ZOOM,
      },
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#efeae2' } },
      { id: 'fallback', type: 'raster', source: 'fallback' },
    ],
  };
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
      listPrice: listing.listPrice ?? null,
      priceLabel: formatPricePill(listing.listPrice),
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
