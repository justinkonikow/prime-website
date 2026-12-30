import { isExpiredRecord } from './public-display.mjs';
import { formatPricePill } from './ontario-coordinates.mjs';

export const MAP_TILE_PATH = '/api/map/tiles/';
export const MAP_ATTRIBUTION = '© OpenStreetMap contributors';
export const VOYAGER_ATTRIBUTION = '© OpenStreetMap contributors © CARTO';
export const VOYAGER_TILE = 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png';
export const VOYAGER_PROBE = 'https://basemaps.cartocdn.com/rastertiles/voyager/10/280/376.png';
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
  { id: 'background', type: 'background', paint: { 'background-color': '#e7eef2' } },
  { id: 'earth', type: 'fill', source: 'protomaps', 'source-layer': 'earth', paint: { 'fill-color': '#f6f3ec' } },
  { id: 'landcover', type: 'fill', source: 'protomaps', 'source-layer': 'landcover', paint: { 'fill-color': '#c5ddb4', 'fill-opacity': 0.92 } },
  { id: 'landuse', type: 'fill', source: 'protomaps', 'source-layer': 'landuse', paint: { 'fill-color': '#e7e1d4', 'fill-opacity': 0.72 } },
  { id: 'water', type: 'fill', source: 'protomaps', 'source-layer': 'water', paint: { 'fill-color': '#8fbfd8' } },
  {
    id: 'roads-case',
    type: 'line',
    source: 'protomaps',
    'source-layer': 'roads',
    paint: { 'line-color': '#c4bbae', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 11, 2.4, 14, 8] },
  },
  {
    id: 'roads',
    type: 'line',
    source: 'protomaps',
    'source-layer': 'roads',
    paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.3, 11, 1.4, 14, 5.5] },
  },
  {
    id: 'roads-major',
    type: 'line',
    source: 'protomaps',
    'source-layer': 'roads',
    filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]],
    paint: { 'line-color': '#f4d7a2', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.8, 11, 2.2, 14, 6] },
  },
  { id: 'buildings', type: 'fill', source: 'protomaps', 'source-layer': 'buildings', minzoom: 13, paint: { 'fill-color': '#ddd4c6', 'fill-opacity': 0.95 } },
  {
    id: 'places',
    type: 'symbol',
    source: 'protomaps',
    'source-layer': 'places',
    layout: {
      'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
      'text-font': ['Noto Sans Regular'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 8, 11, 13, 14],
    },
    paint: { 'text-color': '#1c2838', 'text-halo-color': '#f7f4ee', 'text-halo-width': 1.6 },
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
  return rasterStyle('PRIME voyager map', VOYAGER_TILE, VOYAGER_ATTRIBUTION);
}

export function osmRasterStyle() {
  return rasterStyle('PRIME osm map', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', MAP_ATTRIBUTION);
}

export function voyagerTileUsable(byteLength) {
  return Number(byteLength) > 8000;
}

function rasterStyle(name, tile, attribution) {
  return {
    version: 8,
    name,
    glyphs: 'https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf',
    sources: {
      fallback: {
        type: 'raster',
        tiles: [tile],
        tileSize: 256,
        attribution,
        maxzoom: MAP_MAX_ZOOM,
      },
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#e7eef2' } },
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
