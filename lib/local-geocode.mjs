import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SCALE = 100000;
export const LOCAL_BOUNDS = { west: -83.15, south: 42.15, east: -80.05, north: 44.05 };
const PLACE_RANK = { city: 5, town: 4, village: 3, suburb: 2, hamlet: 1 };

const FOLDS = [
  [/\bstreet\b/g, 'st'],
  [/\bavenue\b/g, 'ave'],
  [/\broad\b/g, 'rd'],
  [/\bboulevard\b/g, 'blvd'],
  [/\bdrive\b/g, 'dr'],
  [/\bcourt\b/g, 'ct'],
  [/\bcrescent\b/g, 'cres'],
  [/\blane\b/g, 'ln'],
  [/\bplace\b/g, 'pl'],
  [/\bterrace\b/g, 'ter'],
  [/\bcircle\b/g, 'cir'],
];

let cached = null;
let cachedPath = '';

export function defaultIndexPath() {
  return path.join(process.cwd(), 'data', 'map', 'geocode-index.json.gz');
}

export function insideLocalBounds(lat, lng) {
  return lat >= LOCAL_BOUNDS.south && lat <= LOCAL_BOUNDS.north && lng >= LOCAL_BOUNDS.west && lng <= LOCAL_BOUNDS.east;
}

function round(value) {
  return Math.round(Number(value) * SCALE) / SCALE;
}

export function normalizeAddress(value) {
  let text = String(value || '').toLowerCase();
  text = text.replace(/\b[a-z]\d[a-z]\s?\d[a-z]\d\b/g, ' ');
  text = text.replace(/\b(ontario|canada)\b/g, ' ');
  text = text.replace(/[^a-z0-9]+/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  text = text.replace(/\bon\b/g, ' ').replace(/\s+/g, ' ').trim();
  for (const [pattern, replacement] of FOLDS) text = text.replace(pattern, replacement);
  return text.replace(/\s+/g, ' ').trim();
}

function streetKey(key) {
  return key.replace(/^\d+[a-z]?\s+/, '');
}

function parseTags(line) {
  const start = line.indexOf(' T');
  if (start < 0) return null;
  let body = line.slice(start + 2);
  const coordAt = body.search(/ [xy]-?\d/);
  if (coordAt >= 0) body = body.slice(0, coordAt);
  const tags = {};
  let current = '';
  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];
    if (char === '\\' && i + 1 < body.length) {
      current += body[i + 1];
      i += 1;
      continue;
    }
    if (char === ',') {
      const eq = current.indexOf('=');
      if (eq > 0) tags[current.slice(0, eq)] = current.slice(eq + 1);
      current = '';
      continue;
    }
    current += char;
  }
  const eq = current.indexOf('=');
  if (eq > 0) tags[current.slice(0, eq)] = current.slice(eq + 1);
  return tags;
}

function featureCenter(geometry) {
  if (!geometry || !geometry.type) return null;
  if (geometry.type === 'Point' && Array.isArray(geometry.coordinates)) return geometry.coordinates;
  const ring = geometry.type === 'Polygon' ? geometry.coordinates && geometry.coordinates[0]
    : geometry.type === 'MultiPolygon' ? geometry.coordinates && geometry.coordinates[0] && geometry.coordinates[0][0]
    : geometry.type === 'LineString' ? geometry.coordinates
    : null;
  if (!Array.isArray(ring) || !ring.length) return null;
  let lat = 0;
  let lng = 0;
  let count = 0;
  for (const pair of ring) {
    if (!Array.isArray(pair) || pair.length < 2) continue;
    lng += Number(pair[0]);
    lat += Number(pair[1]);
    count += 1;
  }
  if (!count) return null;
  return [lng / count, lat / count];
}

function pointFromTags(tags, lat, lng) {
  if (!insideLocalBounds(lat, lng)) return null;
  const rank = PLACE_RANK[tags.place];
  if (rank && tags.name) {
    const key = normalizeAddress(tags.name);
    if (!key) return null;
    return { kind: 'place', key, lat, lng, rank };
  }
  const number = tags['addr:housenumber'];
  const street = tags['addr:street'];
  if (!number || !street) return null;
  const city = tags['addr:city'] || tags['addr:place'] || '';
  const key = normalizeAddress(`${number} ${street} ${city}`);
  if (!key) return null;
  return { kind: 'address', key, lat, lng };
}

export function pointFromFeature(feature) {
  if (!feature || feature.type !== 'Feature') return null;
  const center = featureCenter(feature.geometry);
  if (!center) return null;
  return pointFromTags(feature.properties || {}, round(center[1]), round(center[0]));
}

export function pointFromOpl(line) {
  if (typeof line !== 'string' || !line) return null;
  const coord = / x(-?\d+(?:\.\d+)?) y(-?\d+(?:\.\d+)?)/.exec(line);
  if (!coord) return null;
  const lng = round(coord[1]);
  const lat = round(coord[2]);
  const tags = parseTags(line);
  if (!tags) return null;
  return pointFromTags(tags, lat, lng);
}

export function createGeocodeIndex() {
  return { addresses: new Map(), places: new Map(), streetBuckets: new Map() };
}

export function addGeocodePoint(index, point) {
  if (!index || !point || !point.key || !insideLocalBounds(point.lat, point.lng)) return;
  if (point.kind === 'place') {
    const existing = index.places.get(point.key);
    if (!existing || point.rank > existing.rank) index.places.set(point.key, { lat: point.lat, lng: point.lng, rank: point.rank || 0 });
    return;
  }
  if (!index.addresses.has(point.key)) index.addresses.set(point.key, { lat: point.lat, lng: point.lng });
  const street = streetKey(point.key);
  if (!street || street === point.key) return;
  const bucket = index.streetBuckets.get(street) || { lat: 0, lng: 0, n: 0 };
  bucket.lat += point.lat;
  bucket.lng += point.lng;
  bucket.n += 1;
  index.streetBuckets.set(street, bucket);
}

export function finishGeocodeIndex(index) {
  const streets = new Map();
  for (const [key, bucket] of index.streetBuckets) {
    streets.set(key, { lat: round(bucket.lat / bucket.n), lng: round(bucket.lng / bucket.n) });
  }
  const places = new Map();
  for (const [key, point] of index.places) places.set(key, { lat: point.lat, lng: point.lng });
  return { addresses: index.addresses, streets, places };
}

export function indexFromPoints(points) {
  const index = createGeocodeIndex();
  for (const point of Array.isArray(points) ? points : []) addGeocodePoint(index, point);
  return finishGeocodeIndex(index);
}

function pack(point) {
  return [Math.round(point.lat * SCALE), Math.round(point.lng * SCALE)];
}

function unpack(pair) {
  if (!Array.isArray(pair) || pair.length < 2) return null;
  const lat = round(pair[0] / SCALE);
  const lng = round(pair[1] / SCALE);
  if (!insideLocalBounds(lat, lng)) return null;
  return { lat, lng };
}

function packMap(map) {
  const out = {};
  for (const [key, point] of map) out[key] = pack(point);
  return out;
}

function unpackMap(raw) {
  const map = new Map();
  if (!raw || typeof raw !== 'object') return map;
  for (const [key, pair] of Object.entries(raw)) {
    const point = unpack(pair);
    if (point) map.set(key, point);
  }
  return map;
}

export function encodeIndex(index) {
  return {
    version: 1,
    notice: 'Contains information from OpenStreetMap, available under the Open Database License. © OpenStreetMap contributors.',
    addresses: packMap(index.addresses),
    streets: packMap(index.streets),
    places: packMap(index.places),
  };
}

export function decodeIndex(json) {
  return {
    addresses: unpackMap(json && json.addresses),
    streets: unpackMap(json && json.streets),
    places: unpackMap(json && json.places),
  };
}

export function loadLocalIndex(file = defaultIndexPath()) {
  if (cached && cachedPath === file) return cached;
  const empty = { addresses: new Map(), streets: new Map(), places: new Map() };
  if (!fs.existsSync(file)) {
    cached = empty;
    cachedPath = file;
    return cached;
  }
  const json = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'));
  cached = decodeIndex(json);
  cachedPath = file;
  return cached;
}

export function lookupLocal(address, index) {
  if (!index || typeof address !== 'string' || !address.trim() || address.length > 200) return null;
  const key = normalizeAddress(address);
  if (!key) return null;
  const exact = index.addresses && index.addresses.get(key);
  if (exact) return { lat: exact.lat, lng: exact.lng };
  const street = index.streets && (index.streets.get(streetKey(key)) || index.streets.get(key));
  if (street) return { lat: street.lat, lng: street.lng };
  const place = index.places && index.places.get(key);
  if (place) return { lat: place.lat, lng: place.lng };
  return null;
}
