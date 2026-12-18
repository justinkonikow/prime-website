import { BOARD_CATALOG } from './board-catalog.mjs';
import { geocodeAddress, geocoderAllowed } from './geocode.mjs';
import { isExpiredRecord, publicStreet } from './public-display.mjs';

export { BOARD_CATALOG };

const DAY = 24 * 60 * 60 * 1000;
const MAX_AGE = DAY;
const VOW_TERM = 90 * DAY;

let memory = null;

export function liveBoardState() {
  if (!memory) memory = createBoardState();
  return memory;
}

export function createBoardState() {
  const state = {};
  for (const name of Object.keys(BOARD_CATALOG)) {
    state[name] = { records: [], acceptances: [], access: [] };
  }
  return state;
}

function specFor(namespace) {
  const spec = BOARD_CATALOG[namespace];
  if (!spec) throw new Error('Unknown board.');
  return spec;
}

function agreementId(spec, env) {
  const value = env && env[spec.agreementEnv];
  return typeof value === 'string' && value.trim() ? value.trim() : spec.agreementPlaceholder;
}

function stamp(spec, row, now, env) {
  if (isExpiredRecord(row)) return null;
  if (row && row.source_board && row.source_board !== spec.source_board) throw new Error('A record cannot claim another board.');
  const id = String(row && (row.id || row.ListingKey) || '').trim();
  const listOfficeName = String(row && (row.listOfficeName || row.ListOfficeName) || '').trim();
  if (!id || !listOfficeName) return null;
  return {
    id,
    source_board: spec.source_board,
    licence_type: spec.licence_type,
    agreement_id: agreementId(spec, env),
    listOfficeName,
    address: publicStreet(row),
    status: 'Active',
    syncedAt: now,
  };
}

export function ingest(state, namespace, rows, now, env = {}) {
  const spec = specFor(namespace);
  const bucket = state[namespace];
  if (!bucket) throw new Error('Unknown board.');
  const records = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const next = stamp(spec, row, now, env);
    if (next) records.push(next);
  }
  bucket.records = records;
  return { namespace, stored: records.length };
}

function visibleRecords(state, namespace, now) {
  const spec = specFor(namespace);
  const bucket = state[namespace];
  const keep = [];
  const retained = [];
  for (const record of bucket.records) {
    const age = now - record.syncedAt;
    const fresh = Number.isFinite(record.syncedAt) && record.syncedAt <= now && age <= spec.maxDisplayAgeMs && !isExpiredRecord(record);
    if (spec.retentionMs != null && age > spec.retentionMs) continue;
    retained.push(record);
    if (fresh && record.licence_type === spec.licence_type && record.source_board === spec.source_board) keep.push(record);
  }
  bucket.records = retained;
  return keep;
}

export function separateQueries(state, namespaces, now) {
  const names = Array.isArray(namespaces) ? namespaces : [];
  if (!names.length) throw new Error('Choose a board.');
  if (new Set(names).size !== names.length) throw new Error('Boards cannot be combined.');
  return names.map(namespace => {
    const spec = specFor(namespace);
    return {
      namespace,
      disclaimer: spec.disclaimer,
      listings: visibleRecords(state, namespace, now),
    };
  });
}

export function combineBoards() {
  throw new Error('Boards cannot be combined.');
}

export function publicIdxBlocks(state, now) {
  const names = Object.keys(BOARD_CATALOG).filter(name => BOARD_CATALOG[name].licence_type === 'idx');
  return separateQueries(state, names, now);
}

export function acceptBoardTerms(state, namespace, { email, at }) {
  const spec = specFor(namespace);
  if (spec.licence_type !== 'vow') throw new Error('Terms acceptance is stored per VOW board.');
  const address = String(email || '').trim().toLowerCase();
  if (!address || !address.includes('@')) throw new Error('An email is required.');
  const row = { email: address, acceptedAt: at, expiresAt: at + VOW_TERM };
  const list = state[namespace].acceptances;
  const index = list.findIndex(item => item.email === address);
  if (index >= 0) list[index] = row;
  else list.push(row);
  return { namespace, expiresAt: row.expiresAt };
}

export function vowAccessOpen(state, namespace, email, now) {
  const spec = specFor(namespace);
  if (spec.licence_type !== 'vow') return false;
  const address = String(email || '').trim().toLowerCase();
  const row = state[namespace].acceptances.find(item => item.email === address);
  return Boolean(row && row.expiresAt > now);
}

export function noteAccess(state, namespace, entry, now) {
  const spec = specFor(namespace);
  if (!spec.accessLogMonths) return { logged: false };
  if (!entry || typeof entry !== 'object') throw new Error('Access logs do not store listing content.');
  if ('address' in entry || 'ListingKey' in entry || 'UnparsedAddress' in entry) throw new Error('Access logs do not store listing content.');
  const bucket = state[namespace];
  bucket.access.push({ at: now, actor: String(entry.actor || '').slice(0, 120), action: String(entry.action || 'view').slice(0, 40) });
  const keepAfter = now - spec.accessLogMonths * 30 * DAY;
  bucket.access = bucket.access.filter(item => item.at >= keepAfter);
  return { logged: true };
}

export function storeRecordCoordinates(state, namespace, listing, now, env = {}) {
  const spec = specFor(namespace);
  if (!listing || !listing.address || listing.lat == null || listing.lng == null) return false;
  if (isExpiredRecord(listing)) return false;
  const bucket = state[namespace];
  if (!bucket) throw new Error('Unknown board.');
  const id = String(listing.id || '').trim();
  const listOfficeName = String(listing.listOfficeName || '').trim();
  if (!id || !listOfficeName) return false;
  const lat = Number(listing.lat);
  const lng = Number(listing.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  const existing = bucket.records.find(record => record.id === id);
  if (existing) {
    if (!existing.address) return false;
    existing.lat = lat;
    existing.lng = lng;
    existing.geocodedAt = now;
    return true;
  }
  bucket.records.push({
    id,
    source_board: spec.source_board,
    licence_type: spec.licence_type,
    agreement_id: agreementId(spec, env),
    listOfficeName,
    address: listing.address,
    status: 'Active',
    syncedAt: now,
    lat,
    lng,
    geocodedAt: now,
  });
  return true;
}

export async function geocodeStoredRecords(state, namespace, geocode, now) {
  const bucket = state[namespace];
  if (!bucket) throw new Error('Unknown board.');
  for (const record of bucket.records) {
    if (!record.address || record.lat != null || isExpiredRecord(record)) continue;
    const point = await geocode(record.address);
    if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
    record.lat = point.lat;
    record.lng = point.lng;
    record.geocodedAt = now;
  }
}

export async function fillMissingCoordinates(listings, { namespace = 'trreb_idx', state = liveBoardState(), env = {}, fetchImpl, geocode, index, now = Date.now() } = {}) {
  const rows = Array.isArray(listings) ? listings : [];
  for (const listing of rows) {
    if (!listing || !listing.address || isExpiredRecord(listing)) {
      if (listing) {
        listing.lat = null;
        listing.lng = null;
      }
      continue;
    }
    if (listing.lat != null && listing.lng != null) {
      storeRecordCoordinates(state, namespace, listing, now, env);
      continue;
    }
    let point = null;
    if (typeof geocode === 'function') point = await geocode(listing.address);
    else if (env.NOMINATIM_BASE_URL) {
      if (geocoderAllowed(env.NOMINATIM_BASE_URL)) {
        point = await geocodeAddress(listing.address, { baseUrl: env.NOMINATIM_BASE_URL, fetchImpl });
      }
    } else {
      point = await geocodeAddress(listing.address, { index });
    }
    if (point) {
      listing.lat = point.lat;
      listing.lng = point.lng;
      storeRecordCoordinates(state, namespace, listing, now, env);
    }
  }
  return rows;
}

export async function runSync(state, namespace, { env = {}, now = Date.now(), source } = {}) {
  const spec = specFor(namespace);
  const token = env[spec.credentialEnv];
  if (typeof token !== 'string' || !token.trim()) return { ok: false, reason: 'missing-credential' };
  if (typeof source !== 'function') return { ok: false, reason: 'fixture-source-required' };
  const rows = await source();
  if (!Array.isArray(rows)) return { ok: false, reason: 'fixture-source-required' };
  const saved = ingest(state, namespace, rows, now, env);
  return { ok: true, reason: 'synced', namespace: saved.namespace };
}
