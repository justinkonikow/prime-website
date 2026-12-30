import { MEMBER_RESIDENTIAL_TYPES, VowError } from './vow-client.mjs';
import { assertFeedFresh } from './vow-policy.mjs';
import { isExpiredRecord, publicStreet } from './public-display.mjs';
import { communityScope, foldPlace, rowMatchesCity, rowMatchesQuery, saintNameVariants, scopeClause, searchTokens } from './community-search.mjs';
import { residentialSearchesFor } from './area-feeds.mjs';
import { knownPlace, normalizeListingSearch, placeClause, queryLeavesLondon, wantsSouthwestDefault, sortListingMedia } from './listing-search.mjs';
import { preflightFixturesEnabled, preflightListing, preflightPhotos, preflightSearch } from './preflight-fixtures.mjs';
import { citiesNearBounds, listingInBounds, resolveListingCoordinates } from './ontario-coordinates.mjs';
import { DETAIL_PHOTO_TOP, DETAIL_SELECT, detailFieldsFromRow, detailSelectRejected, mapListingRooms, mapOpenHouses } from './listing-detail.mjs';
import { preflightOpenHouses, preflightRooms } from './preflight-fixtures.mjs';
import { cardMatchesExtraFilters, extraFilterClauses, SEARCH_FILTER_KEYS } from './listing-filters.mjs';

export const ACTIVE_LISTING_CAP = 100;
export const AMPRE_PROPERTY_URL = 'https://query.ampre.ca/odata/Property';
export const AMPRE_ROOMS_URL = 'https://query.ampre.ca/odata/PropertyRooms';
export const AMPRE_OPEN_HOUSE_URL = 'https://query.ampre.ca/odata/OpenHouse';
export const PROVEN_BASE_SELECT = [
  'ListingKey', 'ListingId', 'StandardStatus', 'MlsStatus', 'TransactionType', 'PropertyType',
  'PropertySubType', 'ListPrice', 'UnparsedAddress', 'StreetNumber', 'StreetName', 'City', 'CityRegion', 'PostalCode', 'BedroomsTotal', 'BathroomsTotalInteger',
  'ListOfficeName', 'ListAgentFullName', 'InternetEntireListingDisplayYN', 'InternetAddressDisplayYN',
  'ModificationTimestamp', 'Latitude', 'Longitude',
].join(',');
const OPTIONAL_CARD_FIELDS = ['DaysOnMarket', 'BuildingAreaTotal', 'LivingAreaRange', 'ParkingTotal', 'Basement', 'WaterfrontYN', 'ListingContractDate'];
const SELECT = PROVEN_BASE_SELECT + ',' + OPTIONAL_CARD_FIELDS.join(',');
const strippedSelectFields = new Set();
export { DETAIL_SELECT, SELECT as CARD_SELECT };

export function undefinedSelectProperty(message) {
  const match = String(message || '').match(/The property '([^']+)', used in a query expression, is not defined in type 'Property'/);
  return match ? match[1] : '';
}

export function clearStrippedSelectFields() {
  strippedSelectFields.clear();
}

function selectWithoutStripped(select) {
  return String(select || '').split(',').map(field => field.trim()).filter(field => field && !strippedSelectFields.has(field)).join(',');
}

function selectFromUrl(requestUrl) {
  const match = String(requestUrl).match(/[?&]\$select=([^&]*)/);
  return match ? decodeURIComponent(match[1]) : '';
}

function replaceSelect(requestUrl, select) {
  const encoded = encodeURIComponent(select);
  if (/[?&]\$select=/.test(requestUrl)) return String(requestUrl).replace(/([?&]\$select=)[^&]*/, '$1' + encoded);
  return requestUrl + (String(requestUrl).includes('?') ? '&' : '?') + '$select=' + encoded;
}

function applyCachedSelect(requestUrl) {
  const current = selectFromUrl(requestUrl);
  if (!current) return requestUrl;
  const next = selectWithoutStripped(current);
  return next && next !== current ? replaceSelect(requestUrl, next) : requestUrl;
}
const SKEW_MS = 2 * 60 * 1000;
export const MEDIA_SELECT_FIELDS = 'MediaURL,Order,MediaCategory,MediaType,MimeType,ShortDescription,LongDescription,PreferredPhotoYN,ImageWidth,ImageHeight,ImageSizeDescription';
export const MEDIA_SELECT_NO_MIME = 'MediaURL,Order,MediaCategory,MediaType,ShortDescription,LongDescription,PreferredPhotoYN,ImageWidth,ImageHeight,ImageSizeDescription';
export const MEDIA_SELECT_PROVEN = 'MediaURL,Order,MediaCategory,MediaType,ShortDescription,ImageSizeDescription';
export const MEDIA_SELECT_FALLBACK = 'MediaURL,Order';
export const MEDIA_SELECT_CHAIN = [MEDIA_SELECT_FIELDS, MEDIA_SELECT_NO_MIME, MEDIA_SELECT_PROVEN, MEDIA_SELECT_FALLBACK];

function mediaExpand(select = MEDIA_SELECT_FIELDS, top = 12) {
  return 'Media($select=' + select + ';$top=' + top + ')';
}

export function idxToken(env = process.env) {
  return typeof env.AMPRE_IDX_TOKEN === 'string' ? env.AMPRE_IDX_TOKEN.trim() : '';
}

function logIdxFailure(status, payload, token) {
  const error = payload && typeof payload.error === 'object' ? payload.error : null;
  let code = error && typeof error.code === 'string' ? error.code.replace(/[\r\n]+/g, ' ').slice(0, 80) : '';
  let message = error && typeof error.message === 'string' ? error.message.replace(/[\r\n]+/g, ' ').slice(0, 180) : '';
  if (token) {
    if (code.includes(token)) code = '';
    if (message.includes(token)) message = '';
  }
  console.error(JSON.stringify({ source: 'ampre-idx', status: Number(status) || 0, code, message }));
}

export function activeListingsUnavailable(reason = 'unavailable') {
  return {
    available: false,
    live: false,
    count: 0,
    listings: [],
    listing: null,
    refreshedAt: null,
    capped: false,
    reason,
    feedMatchCount: null,
    error: 'Active listings are unavailable. This page is not showing sample listings.',
  };
}

function quote(value) {
  return String(value).replaceAll("'", "''");
}

function residentialFilter() {
  return '(' + MEMBER_RESIDENTIAL_TYPES.map(type => "PropertyType eq '" + type + "'").join(' or ') + ')';
}

export function filterNumber(raw) {
  if (raw === undefined || raw === null || raw === '') return '';
  const cleaned = String(raw).replace(/[$,\s]/g, '');
  if (!/^\d{1,12}$/.test(cleaned)) throw new VowError(400, 'Enter valid price, bedroom and bathroom filters.');
  return cleaned;
}

function numericFilter(input) {
  const filters = [];
  const numbers = {};
  for (const [key, field] of [['minPrice', 'ListPrice'], ['maxPrice', 'ListPrice'], ['beds', 'BedroomsTotal'], ['baths', 'BathroomsTotalInteger']]) {
    const cleaned = filterNumber(input[key]);
    if (!cleaned) continue;
    numbers[key] = Number(cleaned);
    filters.push(field + ' ' + (key === 'maxPrice' ? 'le' : 'ge') + ' ' + cleaned);
  }
  if (numbers.minPrice != null && numbers.maxPrice != null && numbers.minPrice > numbers.maxPrice)
    throw new VowError(400, 'Minimum price must be less than maximum price.');
  return filters;
}

function placeSearches(name) {
  const mapped = residentialSearchesFor(name);
  if (mapped) return mapped;
  const scope = communityScope(name);
  if (scope && scope.community && scope.city) return [{ city: scope.city, community: scope.community }];
  return null;
}

// A town name from home or /listings/ uses the area page's feed inputs.
export function expandAreaSearches(input = {}) {
  let city = typeof input.city === 'string' ? input.city.trim() : '';
  const rawTerm = typeof input.q === 'string' ? input.q.trim() : '';
  const term = rawTerm ? normalizeListingSearch(rawTerm).query : '';
  if (rawTerm && term && term !== rawTerm) input = { ...input, q: term };
  if (term && (!city || city === 'London') && queryLeavesLondon(term)) {
    city = '';
    input = { ...input, city: '' };
  }
  const cityHits = city && city !== 'All' && city !== 'All Ontario' ? placeSearches(city) : null;
  const termHits = term ? placeSearches(term) : null;
  const place = term ? knownPlace(term) : null;
  let chosen = null;
  let keepTerm = '';
  if (place && place.kind === 'community' && (!city || city === 'All' || city === 'All Ontario' || foldPlace(term) === foldPlace(city))) {
    return [{ ...input, city: '', q: term }];
  }
  if (termHits && (!city || city === 'All' || city === 'All Ontario' || foldPlace(term) === foldPlace(city))) chosen = termHits;
  else if (cityHits && !term) chosen = cityHits;
  else if (cityHits && term && !termHits) {
    chosen = cityHits;
    keepTerm = term;
  }
  if (!chosen) return [input];
  const extras = {};
  for (const key of ['minPrice', 'maxPrice', 'beds', 'baths', 'asset', 'transaction', 'media', 'primeOnly', 'north', 'south', 'east', 'west', 'minLat', 'maxLat', 'minLng', 'maxLng', 'bounds', ...SEARCH_FILTER_KEYS]) {
    if (input[key] != null && input[key] !== '') extras[key] = input[key];
  }
  return chosen.map(search => ({ ...extras, ...search, ...(keepTerm ? { q: keepTerm } : {}) }));
}

export function activeListingQuery(input = {}, key = '') {
  const expanded = key ? null : expandAreaSearches(input);
  const source = expanded && expanded.length === 1 ? expanded[0] : input;
  const filters = [];
  if (!key) {
    const assetClause = assetFilter(source);
    const transaction = transactionFilter(source);
    if (assetClause) filters.push(assetClause);
    filters.push("StandardStatus eq 'Active'");
    if (transaction) filters.push(transaction);
    filters.push('InternetEntireListingDisplayYN eq true');
  } else {
    filters.push("StandardStatus eq 'Active'", 'InternetEntireListingDisplayYN eq true');
  }
  if (key) {
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(key)) throw new VowError(400, 'That listing address is not valid.');
    filters.push("ListingKey eq '" + key + "'");
  }
  const city = typeof source.city === 'string' ? source.city.trim() : '';
  if (!key && city && city !== 'All' && city !== 'All Ontario') {
    if (!/^[A-Za-z][A-Za-z .'-]{0,60}$/.test(city)) throw new VowError(400, 'Choose a city using letters and spaces.');
    const scope = communityScope(city);
    if (scope && scope.community) filters.push(scopeClause(scope, quote));
    else {
      filters.push(cityNameClause(city));
    }
  }
  const community = !key && typeof source.community === 'string' ? source.community.trim() : '';
  if (community) {
    if (!/^[A-Za-z][A-Za-z .'-]{0,60}$/.test(community)) throw new VowError(400, 'Choose a community using letters and spaces.');
    filters.push("CityRegion eq '" + quote(community) + "'");
  }
  const rawTerm = !key && typeof source.q === 'string' ? source.q.trim().slice(0, 80) : '';
  const term = rawTerm ? normalizeListingSearch(rawTerm).query.slice(0, 80) : '';
  if (rawTerm) {
    if (!/^[\w .,'#-]{1,80}$/.test(rawTerm)) throw new VowError(400, 'Narrow the address search and try again.');
    if (!term) throw new VowError(400, 'Narrow the address search and try again.');
    filters.push(searchTermClause(term));
  }
  const bounds = readMapBounds(source);
  if (!key && wantsSouthwestDefault(source) && !bounds) filters.push(cityNameClause('London'));
  if (!key && wantsPrimeOnly(source)) filters.push(primeOfficeClause());
  if (!key && bounds && (!city || city === 'All' || city === 'All Ontario')) {
    const nearby = citiesNearBounds(bounds);
    if (nearby.length === 1) filters.push(cityNameClause(nearby[0]));
    else if (nearby.length > 1) filters.push('(' + nearby.map(name => cityNameClause(name)).join(' or ') + ')');
  }
  filters.push(...numericFilter(source));
  filters.push(...extraFilterClauses(source));
  const params = new URLSearchParams();
  params.set('$filter', filters.join(' and '));
  params.set('$select', key ? DETAIL_SELECT : SELECT);
  params.set('$top', key ? '1' : String(ACTIVE_LISTING_CAP));
  if (!key) params.set('$orderby', 'ModificationTimestamp desc,ListingKey asc');
  params.set('$count', 'true');
  return params;
}

// AMPRE rejects application/x-www-form-urlencoded queries: `$` must stay
// literal and spaces must be %20. URLSearchParams emits %24 and `+`.
export function odataQueryString(params) {
  return [...params.entries()].map(([key, value]) => key + '=' + encodeURIComponent(String(value))).join('&');
}

function wantsPrimeOnly(input) {
  return Boolean(input && (input.primeOnly === true || input.primeOnly === 'true'));
}

function coordNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function readMapBounds(input = {}) {
  let west = coordNumber(input.west ?? input.minLng);
  let south = coordNumber(input.south ?? input.minLat);
  let east = coordNumber(input.east ?? input.maxLng);
  let north = coordNumber(input.north ?? input.maxLat);
  if (typeof input.bounds === 'string' && input.bounds.trim()) {
    const parts = input.bounds.split(',').map(part => Number(part.trim()));
    if (parts.length === 4 && parts.every(Number.isFinite)) {
      west = parts[0];
      south = parts[1];
      east = parts[2];
      north = parts[3];
    }
  }
  if (west == null || south == null || east == null || north == null) return null;
  if (south < -90 || north > 90 || west < -180 || east > 180 || south >= north || west >= east) {
    throw new VowError(400, 'Choose a valid map area.');
  }
  return { west, south, east, north };
}

function rowInBounds(card, bounds) {
  return listingInBounds(card, bounds);
}

function assetChoice(input = {}) {
  const asset = String(input.asset || 'residential');
  if (asset === 'all' || asset === 'commercial' || asset === 'farm' || asset === 'residential' || asset === 'recreational') return asset;
  return 'residential';
}

function transactionChoice(input = {}) {
  const transaction = String(input.transaction || 'sale');
  if (transaction === 'all' || transaction === 'lease' || transaction === 'sale') return transaction;
  return 'sale';
}

function assetFilter(input = {}) {
  const asset = assetChoice(input);
  if (asset === 'all') return '';
  if (asset === 'commercial') return "(PropertyType eq 'Commercial' or startswith(PropertyType,'Commercial'))";
  if (asset === 'farm') return "(PropertyType eq 'Farm' or PropertyType eq 'Land' or PropertyType eq 'Vacant Land' or PropertySubType eq 'Farm' or PropertySubType eq 'Land' or PropertySubType eq 'Vacant Land' or PropertySubType eq 'Agricultural')";
  if (asset === 'recreational') return '';
  return residentialFilter();
}

function transactionFilter(input = {}) {
  const transaction = transactionChoice(input);
  if (transaction === 'all') return '';
  if (transaction === 'lease') return "(TransactionType eq 'For Lease' or TransactionType eq 'For Sale or Lease')";
  return "TransactionType eq 'For Sale'";
}

function farmRow(row) {
  const type = String(row && row.PropertyType || '');
  const sub = String(row && row.PropertySubType || '');
  return type === 'Farm' || type === 'Land' || type === 'Vacant Land' || sub === 'Farm' || sub === 'Land' || sub === 'Vacant Land' || sub === 'Agricultural';
}

function commercialRow(row) {
  const type = String(row && row.PropertyType || '');
  return type === 'Commercial' || type.startsWith('Commercial');
}

function leaseRow(row) {
  const transaction = String(row && row.TransactionType || '');
  return transaction === 'For Lease' || transaction === 'For Sale or Lease';
}

function primeOfficeClause(env = process.env) {
  const key = typeof env.PRIME_OFFICE_KEY === 'string' ? env.PRIME_OFFICE_KEY.trim() : '';
  if (key && /^[A-Za-z0-9_-]{1,80}$/.test(key)) return "ListOfficeKey eq '" + quote(key) + "'";
  return "(contains(ListOfficeName,'PRIME REAL ESTATE') or contains(ListOfficeName,'Prime Real Estate'))";
}

const STREET_SUFFIX = /^(st|street|ave|avenue|rd|road|dr|drive|cres|crescent|ct|court|ln|lane|blvd|way|pl|place|pkwy|cir|circle)$/i;

function cityNameClause(city) {
  const parts = saintNameVariants(city).map(form => {
    const safe = quote(form);
    return "(City eq '" + safe + "' or startswith(City,'" + safe + " '))";
  });
  return parts.length === 1 ? parts[0] : '(' + parts.join(' or ') + ')';
}

function fieldContains(field, value) {
  return "contains(" + field + ",'" + quote(value) + "')";
}

function tokenClause(token) {
  const parts = [];
  for (const form of saintNameVariants(token)) {
    parts.push(fieldContains('UnparsedAddress', form));
    parts.push(fieldContains('City', form));
    parts.push(fieldContains('PostalCode', form));
  }
  return '(' + parts.join(' or ') + ')';
}

function streetNumberClause(term) {
  const cleaned = term.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
  const match = cleaned.match(/^(\d+)\s+(.+)$/);
  if (!match) return '';
  let rest = match[2].replace(/\s+st\.?\s+(marys|thomas)$/i, '').trim();
  const parts = rest.split(/\s+/).filter(Boolean);
  if (parts.length > 1 && STREET_SUFFIX.test(parts[parts.length - 1].replace(/\./g, ''))) parts.pop();
  rest = parts.join(' ');
  if (!rest) return '';
  return "(StreetNumber eq '" + quote(match[1]) + "' and contains(StreetName,'" + quote(rest) + "'))";
}

function streetCityRemainder(term) {
  const comma = term.indexOf(',');
  if (comma < 0) return '';
  return term.slice(comma + 1).trim();
}

function streetCityClause(city) {
  const parts = [];
  for (const form of saintNameVariants(city)) {
    parts.push(fieldContains('City', form));
    parts.push(fieldContains('CityRegion', form));
    parts.push(fieldContains('PostalCode', form));
  }
  return parts.length ? '(' + parts.join(' or ') + ')' : '';
}

function searchTermClause(term) {
  const trimmed = normalizeListingSearch(term).query.trim();
  if (/^[A-Z]{1,3}\d{5,10}$/i.test(trimmed)) return "ListingKey eq '" + quote(trimmed.toUpperCase()) + "'";
  const street = streetNumberClause(trimmed);
  if (street) {
    const city = streetCityRemainder(term);
    const cityClause = city ? streetCityClause(normalizeListingSearch(city).query || city) : '';
    return cityClause ? '(' + street + ' and ' + cityClause + ')' : street;
  }
  const compact = trimmed.toUpperCase().replace(/\s+/g, '');
  if (/^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(compact) || /^[A-Z]\d[A-Z]$/.test(compact)) {
    const forms = new Set([trimmed, compact]);
    if (/^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(compact)) forms.add(compact.slice(0, 3) + ' ' + compact.slice(3));
    const clauses = [];
    for (const form of forms) {
      clauses.push(fieldContains('UnparsedAddress', form));
      clauses.push(fieldContains('City', form));
      clauses.push(fieldContains('PostalCode', form));
    }
    return '(' + clauses.join(' or ') + ')';
  }
  const place = knownPlace(trimmed);
  if (place) {
    const clauses = [placeClause(place, quote)];
    for (const form of saintNameVariants(place.name || trimmed)) clauses.push(fieldContains('City', form));
    return '(' + clauses.join(' or ') + ')';
  }
  const clauses = [];
  const forms = new Set([trimmed]);
  for (const form of saintNameVariants(trimmed)) forms.add(form);
  for (const form of forms) {
    clauses.push(fieldContains('UnparsedAddress', form));
    clauses.push(fieldContains('City', form));
    clauses.push(fieldContains('PostalCode', form));
  }
  const tokens = searchTokens(trimmed);
  if (tokens.length >= 2) clauses.push('(' + tokens.map(tokenClause).join(' and ') + ')');
  const scope = communityScope(trimmed);
  if (scope && scope.community) clauses.push(scopeClause(scope, quote));
  return '(' + clauses.join(' or ') + ')';
}

export function activeListingRequestUrl(input = {}, key = '') {
  const params = activeListingQuery(input, key);
  let url = AMPRE_PROPERTY_URL + '?' + odataQueryString(params);
  if (input.media) url += '&$expand=' + mediaExpand();
  return url;
}

export function listingEntityRequestUrl(key, select = DETAIL_SELECT) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(String(key || ''))) throw new VowError(400, 'That listing address is not valid.');
  const params = new URLSearchParams();
  params.set('$select', select);
  return AMPRE_PROPERTY_URL + "('" + key + "')?" + odataQueryString(params);
}

function listingEntityMediaUrl(key, select = MEDIA_SELECT_FIELDS, top = DETAIL_PHOTO_TOP) {
  const params = new URLSearchParams();
  params.set('$select', 'ListingKey,ListingId');
  params.set('$expand', mediaExpand(select, top));
  return AMPRE_PROPERTY_URL + "('" + key + "')?" + odataQueryString(params);
}

export function listingMediaRequestUrl(key, select = MEDIA_SELECT_FIELDS, top = DETAIL_PHOTO_TOP) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(String(key || ''))) throw new VowError(400, 'That listing address is not valid.');
  const params = new URLSearchParams();
  params.set('$filter', "ListingKey eq '" + key + "' and StandardStatus eq 'Active' and InternetEntireListingDisplayYN eq true");
  params.set('$select', 'ListingKey');
  params.set('$expand', mediaExpand(select, top));
  params.set('$top', '1');
  return AMPRE_PROPERTY_URL + '?' + odataQueryString(params);
}

export function publicPhotoUrls(rows, limit = DETAIL_PHOTO_TOP) {
  const list = sortListingMedia(rows);
  const urls = [];
  const cap = Number.isFinite(limit) && limit > 0 ? limit : DETAIL_PHOTO_TOP;
  for (const row of list) {
    const url = typeof row === 'string' ? row : row && row.MediaURL;
    if (typeof url !== 'string' || !url.startsWith('https://') || url.length > 2000) continue;
    if (/[<>"'\s]/.test(url)) continue;
    urls.push(url);
    if (urls.length >= cap) break;
  }
  return urls;
}

function matchesRequestedKey(row, key) {
  return Boolean(row && (row.ListingKey === key || (typeof row.ListingId === 'string' && row.ListingId === key)));
}

function photosForKey(payload, key) {
  const rows = rowsFromPayload(payload) || [];
  const row = rows.find(item => matchesRequestedKey(item, key));
  return publicPhotoUrls(row && row.Media);
}

export async function fetchListingPhotos(key, { env = process.env, fetchImpl = fetch } = {}) {
  const id = String(key || '');
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return [];
  if (preflightFixturesEnabled(env)) return preflightPhotos(id);
  if (!idxToken(env)) return [];
  const token = idxToken(env);
  for (const select of MEDIA_SELECT_CHAIN) {
    const urls = [];
    try { urls.push(listingEntityMediaUrl(id, select)); } catch { return []; }
    try { urls.push(listingMediaRequestUrl(id, select)); } catch { /* the entity request can still succeed */ }
    let selectAccepted = false;
    for (const requestUrl of urls) {
      try {
        const response = await fetchImpl(requestUrl, {
          headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
          redirect: 'error',
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        });
        if (!response?.ok) continue;
        selectAccepted = true;
        const payload = await response.json();
        const photos = photosForKey(payload, id);
        if (photos.length) return photos;
      } catch {
        /* try the next lookup shape */
      }
    }
    if (selectAccepted) return [];
  }
  return [];
}

function numberOrNull(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && /^\d+(\.\d+)?$/.test(value)) return Number(value);
  return null;
}

function displayable(row) {
  return Boolean(row
    && typeof row.ListingKey === 'string'
    && row.ListingKey.trim()
    && row.StandardStatus === 'Active'
    && row.InternetEntireListingDisplayYN === true
    && !isExpiredRecord(row)
    && typeof row.ListOfficeName === 'string'
    && row.ListOfficeName.trim()
    && typeof row.PropertyType === 'string'
    && row.PropertyType.trim());
}

function acceptable(row, input = {}) {
  if (!displayable(row)) return false;
  const asset = assetChoice(input);
  const transaction = transactionChoice(input);
  if (transaction === 'sale' && row.TransactionType !== 'For Sale') return false;
  if (transaction === 'lease' && !leaseRow(row)) return false;
  if (transaction === 'all' && row.TransactionType !== 'For Sale' && !leaseRow(row)) return false;
  if (asset === 'residential' && !MEMBER_RESIDENTIAL_TYPES.includes(row.PropertyType)) return false;
  if (asset === 'commercial' && !commercialRow(row)) return false;
  if (asset === 'farm' && !farmRow(row)) return false;
  if (asset === 'recreational' && row.WaterfrontYN != null && row.WaterfrontYN !== true && row.WaterfrontYN !== 'true') return false;
  return cardMatchesExtraFilters(publicActiveListing(row), input);
}

export function publicActiveListing(row) {
  const address = publicStreet(row);
  const point = resolveListingCoordinates(row, { precise: Boolean(address) });
  return {
    id: row.ListingKey,
    listingId: typeof row.ListingId === 'string' ? row.ListingId : '',
    address,
    city: typeof row.City === 'string' ? row.City : null,
    listPrice: numberOrNull(row.ListPrice),
    beds: numberOrNull(row.BedroomsTotal),
    baths: numberOrNull(row.BathroomsTotalInteger),
    propertyType: row.PropertyType,
    propertySubType: typeof row.PropertySubType === 'string' ? row.PropertySubType : '',
    transactionType: typeof row.TransactionType === 'string' ? row.TransactionType : '',
    listOfficeName: row.ListOfficeName.trim(),
    listAgentName: typeof row.ListAgentFullName === 'string' ? row.ListAgentFullName : null,
    status: 'Active',
    lat: point.lat,
    lng: point.lng,
    photo: publicPhotoUrls(row.Media)[0] || '',
    openHouse: Boolean(row.openHouse),
    openHouses: Array.isArray(row.openHouses) ? row.openHouses : [],
    ...detailFieldsFromRow(row),
  };
}

function outsideResidential(input) {
  const asset = String(input.asset || '');
  const transaction = String(input.transaction || 'sale');
  return asset === 'commercial' || asset === 'farm' || asset === 'recreational' || transaction === 'lease';
}

function fetchedAtFrom(response, now) {
  const headerDate = Date.parse(response.headers?.get?.('date') || '');
  if (!Number.isFinite(headerDate)) return now;
  if (headerDate > now + SKEW_MS) throw new VowError(503, 'Active residential listings are unavailable.');
  return Math.min(headerDate, now);
}

function propertyPathAllowed(pathname) {
  let path = pathname;
  try { path = decodeURIComponent(pathname); } catch { return false; }
  if (path === '/odata/Property') return true;
  return /^\/odata\/Property\('[A-Za-z0-9_-]{1,100}'\)$/.test(path);
}

function rowsFromPayload(payload) {
  if (Array.isArray(payload?.value)) return payload.value;
  if (payload && typeof payload === 'object' && typeof payload.ListingKey === 'string') return [payload];
  return null;
}

async function loadFeed(requestUrl, { env, fetchImpl = fetch, now = Date.now(), single = false } = {}) {
  const token = idxToken(env);
  let url;
  try { url = new URL(requestUrl); }
  catch { throw new VowError(503, 'Active residential listings are unavailable.'); }
  if (url.protocol !== 'https:' || url.hostname !== 'query.ampre.ca' || !propertyPathAllowed(url.pathname) || url.username || url.password || url.hash)
    throw new VowError(503, 'Active residential listings are unavailable.');
  const top = Number(url.searchParams.get('$top'));
  let response;
  try {
    response = await fetchImpl(requestUrl, {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    logIdxFailure(0, null, token);
    throw new VowError(502, 'Active residential listings are unavailable.');
  }
  if (!response?.ok) {
    let body = null;
    try { body = await response.json(); } catch { body = null; }
    logIdxFailure(response.status, body, token);
    const failure = new VowError(502, 'Active residential listings are unavailable.');
    failure.statusCode = response.status;
    failure.odataMessage = odataErrorMessage(body);
    throw failure;
  }
  const fetchedAt = fetchedAtFrom(response, now);
  assertFeedFresh(fetchedAt, now);
  let payload;
  try { payload = await response.json(); }
  catch { throw new VowError(502, 'Active residential listings are unavailable.'); }
  const rows = rowsFromPayload(payload);
  if (!rows) throw new VowError(502, 'Active residential listings are unavailable.');
  if (!single && Number.isFinite(top) && rows.length > top)
    throw new VowError(502, 'Active residential listings are unavailable.');
  return { payload: Array.isArray(payload?.value) ? payload : { ...payload, value: rows }, fetchedAt };
}

async function loadFeedHealed(requestUrl, options = {}) {
  let current = applyCachedSelect(requestUrl);
  for (let retry = 0; retry <= 5; retry++) {
    try {
      return await loadFeed(current, options);
    } catch (error) {
      const bad = error && error.statusCode === 400 ? undefinedSelectProperty(error.odataMessage) : '';
      if (!bad) throw error;
      strippedSelectFields.add(bad);
      const stripped = selectWithoutStripped(selectFromUrl(current));
      current = replaceSelect(current, retry === 5 || !stripped ? PROVEN_BASE_SELECT : stripped);
    }
  }
  return loadFeed(replaceSelect(current, PROVEN_BASE_SELECT), options);
}

function emptyResult(extra) {
  return {
    available: true,
    live: false,
    count: 0,
    listings: [],
    listing: null,
    refreshedAt: null,
    capped: false,
    feedMatchCount: null,
    error: null,
    ...extra,
  };
}

export const ACTIVE_LISTING_CACHE_FRESH_MS = 90 * 1000;
export const ACTIVE_LISTING_CACHE_STALE_MS = 300 * 1000;
export const ACTIVE_LISTING_CACHE_MAX = 300;

const LISTING_CACHE_FIELDS = [
  'asset', 'baths', 'beds', 'bounds', 'city', 'community', 'east', 'limit',
  'maxLat', 'maxLng', 'maxPrice', 'media', 'minLat', 'minLng', 'minPrice', 'minSqft',
  'north', 'openHouses', 'page', 'parking', 'primeOnly', 'q', 'south', 'subtype', 'transaction', 'west', 'basement', 'dom',
];
const listingCache = new Map();
const listingInflight = new Map();
const listingFetchIds = new WeakMap();
let listingFetchSeq = 0;

function listingClock(options = {}) {
  if (typeof options.now === 'function') return options.now();
  if (typeof options.now === 'number' && Number.isFinite(options.now)) return options.now;
  return Date.now();
}

function listingFetchId(fetchImpl) {
  if (!fetchImpl || fetchImpl === fetch) return 'default';
  if (!listingFetchIds.has(fetchImpl)) listingFetchIds.set(fetchImpl, 'fetch-' + (++listingFetchSeq));
  return listingFetchIds.get(fetchImpl);
}

function listingTokenScope(env) {
  const token = idxToken(env);
  if (!token) return 'none';
  let hash = 2166136261;
  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return 'idx-' + (hash >>> 0).toString(16);
}

export function normalizeListingCacheKey(input = {}, scope = 'all') {
  const parts = ['scope=' + scope];
  for (const key of LISTING_CACHE_FIELDS) {
    let value = input[key];
    if (value == null || value === '') continue;
    if (key === 'primeOnly') {
      if (value === true || value === 'true') parts.push('primeOnly=1');
      continue;
    }
    parts.push(key + '=' + String(value).trim());
  }
  return parts.join('&');
}

function listingCacheKey(input, options, scope) {
  return [
    normalizeListingCacheKey(input, scope),
    'fetch=' + listingFetchId(options.fetchImpl),
    'token=' + listingTokenScope(options.env || process.env),
  ].join('|');
}

function cloneListingResult(value) {
  if (!value || typeof value !== 'object') return value;
  return {
    ...value,
    listings: Array.isArray(value.listings) ? value.listings.slice() : value.listings,
  };
}

function touchListingCache(key) {
  const entry = listingCache.get(key);
  if (!entry) return null;
  listingCache.delete(key);
  listingCache.set(key, entry);
  return entry;
}

function storeListingCache(key, value, at) {
  if (!value || value.available !== true) return;
  if (listingCache.has(key)) listingCache.delete(key);
  listingCache.set(key, { at, value: cloneListingResult(value) });
  while (listingCache.size > ACTIVE_LISTING_CACHE_MAX) {
    const oldest = listingCache.keys().next().value;
    listingCache.delete(oldest);
  }
}

export function clearActiveListingCache() {
  listingCache.clear();
  listingInflight.clear();
}

export function activeListingCacheSize() {
  return listingCache.size;
}

function refreshListingCache(key, at, loader) {
  if (listingInflight.has(key)) return listingInflight.get(key);
  const pending = Promise.resolve()
    .then(loader)
    .then(value => {
      storeListingCache(key, value, at);
      return value;
    })
    .finally(() => {
      if (listingInflight.get(key) === pending) listingInflight.delete(key);
    });
  listingInflight.set(key, pending);
  return pending;
}

async function withListingCache(key, options, loader) {
  const now = listingClock(options);
  const hit = touchListingCache(key);
  if (hit && now - hit.at < ACTIVE_LISTING_CACHE_FRESH_MS) return cloneListingResult(hit.value);
  if (hit && now - hit.at < ACTIVE_LISTING_CACHE_STALE_MS) {
    refreshListingCache(key, now, loader).catch(() => {});
    return cloneListingResult(hit.value);
  }
  const pending = refreshListingCache(key, now, loader);
  return cloneListingResult(await pending);
}

async function searchResidentialOnce(input = {}, options = {}, residentialOnly = true) {
  const key = listingCacheKey(input, options, residentialOnly ? 'residential' : 'all');
  return withListingCache(key, options, () => searchResidentialUncached(input, options, residentialOnly));
}

async function searchResidentialUncached(input = {}, { env = process.env, fetchImpl = fetch, now = Date.now() } = {}, residentialOnly = true) {
  const expanded = expandAreaSearches(input);
  const source = expanded.length === 1 ? expanded[0] : input;
  if (preflightFixturesEnabled(env)) return preflightSearch(source);
  if (!idxToken(env)) return activeListingsUnavailable('missing_idx_token');
  if (residentialOnly && outsideResidential(source)) {
    return emptyResult({
      reason: 'residential-only',
      refreshedAt: now,
      error: 'This feed shows active residential sales only. Commercial, farm, recreational and lease listings are on their own pages.',
    });
  }
  try {
    const requestUrl = activeListingRequestUrl(source);
    const { payload, fetchedAt } = await loadFeedHealed(requestUrl, { env, fetchImpl, now });
    const listings = [];
    const seen = new Set();
    const term = typeof source.q === 'string' ? source.q.trim() : '';
    const cityChoice = typeof source.city === 'string' ? source.city.trim() : '';
    const communityChoice = typeof source.community === 'string' ? source.community.trim() : '';
    const bounds = readMapBounds(source);
    const regionalDefault = wantsSouthwestDefault(source);
    for (const row of payload.value) {
      if (!acceptable(row, source) || seen.has(row.ListingKey)) continue;
      if (term && !rowMatchesQuery(row, term)) continue;
      if (cityChoice && cityChoice !== 'All' && cityChoice !== 'All Ontario' && !rowMatchesCity(row, cityChoice)) continue;
      if (communityChoice && !rowMatchesQuery(row, communityChoice)) continue;
      if (regionalDefault && !bounds && !rowMatchesCity(row, 'London')) continue;
      seen.add(row.ListingKey);
      const card = publicActiveListing(row);
      if (!rowInBounds(card, bounds)) continue;
      listings.push(card);
    }
    const openHouseOnly = source.openHouses === true || source.openHouses === '1' || source.openHouses === 'true';
    const visible = openHouseOnly ? await keepOpenHouseListings(listings, { env, fetchImpl, now }) : listings;
    return {
      available: true,
      live: visible.length > 0,
      count: visible.length,
      listings: visible,
      listing: null,
      refreshedAt: fetchedAt,
      capped: listings.length >= ACTIVE_LISTING_CAP,
      feedMatchCount: Number.isSafeInteger(payload['@odata.count']) ? payload['@odata.count'] : null,
      reason: visible.length ? 'ok' : 'empty',
      error: null,
    };
  } catch (error) {
    const unavailable = activeListingsUnavailable(error instanceof VowError && error.status === 400 ? 'invalid' : 'upstream');
    if (error instanceof VowError && error.status === 400) unavailable.error = error.message;
    return unavailable;
  }
}

async function mergeResidential(searches, options, residentialOnly = true) {
  const listings = [];
  const seen = new Set();
  let capped = false;
  let refreshedAt = null;
  for (const search of searches) {
    const result = await searchResidentialOnce(search, options, residentialOnly);
    if (!result.available) return result;
    capped = capped || result.capped;
    refreshedAt = result.refreshedAt || refreshedAt;
    for (const row of result.listings) {
      if (seen.has(row.id)) continue;
      if (listings.length >= ACTIVE_LISTING_CAP) {
        capped = true;
        continue;
      }
      seen.add(row.id);
      listings.push(row);
    }
  }
  return {
    available: true,
    live: listings.length > 0,
    count: listings.length,
    listings,
    listing: null,
    refreshedAt,
    capped,
    feedMatchCount: null,
    reason: listings.length ? 'ok' : 'empty',
    error: null,
  };
}

export async function searchActiveListings(input = {}, options = {}) {
  if (preflightFixturesEnabled(options.env || process.env)) return preflightSearch(input);
  const searches = expandAreaSearches(input);
  if (searches.length > 1) return mergeResidential(searches, options, false);
  return searchResidentialOnce(searches[0], options, false);
}

export async function searchActiveResidential(input = {}, options = {}) {
  const scoped = {
    ...input,
    asset: input.asset || 'residential',
    transaction: input.transaction || 'sale',
  };
  if (outsideResidential(scoped) || scoped.asset === 'all' || scoped.transaction === 'all') {
    if (outsideResidential(scoped)) return searchResidentialOnce(scoped, options, true);
    return searchActiveListings(scoped, options);
  }
  const searches = expandAreaSearches(scoped);
  if (searches.length > 1) return mergeResidential(searches, options, true);
  return searchResidentialOnce(searches[0], options, true);
}

const CLASS_SELECT = SELECT;
const FARM_FILTER = "(PropertyType eq 'Farm' or PropertyType eq 'Land' or PropertyType eq 'Vacant Land' or PropertySubType eq 'Farm' or PropertySubType eq 'Land' or PropertySubType eq 'Vacant Land' or PropertySubType eq 'Agricultural')";
const COMMERCIAL_FILTER = "(PropertyType eq 'Commercial' or startswith(PropertyType,'Commercial'))";
const TYPE_PROBES = [
  ['PropertyType', 'Residential'],
  ['PropertyType', 'Residential Freehold'],
  ['PropertyType', 'Residential Condo & Other'],
  ['PropertyType', 'Farm'],
  ['PropertyType', 'Land'],
  ['PropertyType', 'Vacant Land'],
  ['PropertyType', 'Commercial'],
  ['PropertyType', 'Recreational'],
  ['PropertySubType', 'Farm'],
  ['PropertySubType', 'Vacant Land'],
  ['PropertySubType', 'Agricultural'],
  ['PropertySubType', 'Land'],
  ['PropertySubType', 'Retail'],
  ['PropertySubType', 'Industrial'],
  ['PropertySubType', 'Office'],
];

function cityOr(cities, prefix) {
  return '(' + cities.map(city => {
    const safe = quote(city);
    return prefix ? "(City eq '" + safe + "' or startswith(City,'" + safe + " '))" : "City eq '" + safe + "'";
  }).join(' or ') + ')';
}

function transactionClause(input) {
  const requested = Array.isArray(input.transactions) ? input.transactions : ['sale'];
  const clauses = [];
  if (requested.includes('sale')) clauses.push("TransactionType eq 'For Sale'");
  if (requested.includes('lease')) clauses.push("TransactionType eq 'For Lease'");
  if (requested.includes('sale-or-lease')) clauses.push("TransactionType eq 'For Sale or Lease'");
  if (!clauses.length) throw new VowError(400, 'Choose sale or lease.');
  return clauses.length === 1 ? clauses[0] : '(' + clauses.join(' or ') + ')';
}

function acceptedTransactions(input) {
  const requested = Array.isArray(input.transactions) ? input.transactions : ['sale'];
  const values = [];
  if (requested.includes('sale')) values.push('For Sale');
  if (requested.includes('lease')) values.push('For Lease');
  if (requested.includes('sale-or-lease')) values.push('For Sale or Lease');
  return values;
}

export function classListingQuery(kind, input = {}) {
  if (kind !== 'farm' && kind !== 'commercial') throw new VowError(400, 'Choose farm or commercial listings.');
  const filters = [
    kind === 'commercial' ? COMMERCIAL_FILTER : FARM_FILTER,
    "StandardStatus eq 'Active'",
    transactionClause(input),
    'InternetEntireListingDisplayYN eq true',
  ];
  const cities = Array.isArray(input.cities) ? input.cities : [];
  if (cities.length) {
    if (!cities.every(city => /^[A-Za-z][A-Za-z .'-]{0,40}$/.test(city))) throw new VowError(400, 'Choose a city using letters and spaces.');
    filters.push(cityOr(cities, input.cityPrefix === true));
  }
  const params = new URLSearchParams();
  params.set('$filter', filters.join(' and '));
  params.set('$select', CLASS_SELECT);
  params.set('$top', String(ACTIVE_LISTING_CAP));
  params.set('$orderby', 'ModificationTimestamp desc,ListingKey asc');
  params.set('$count', 'true');
  return params;
}

export function classListingRequestUrl(kind, input = {}) {
  return AMPRE_PROPERTY_URL + '?' + odataQueryString(classListingQuery(kind, input));
}

function matchesClass(row, kind) {
  const type = String(row && row.PropertyType || '');
  const sub = String(row && row.PropertySubType || '');
  if (kind === 'commercial') return type === 'Commercial' || type.startsWith('Commercial');
  return type === 'Farm' || type === 'Land' || type === 'Vacant Land' || sub === 'Farm' || sub === 'Land' || sub === 'Vacant Land' || sub === 'Agricultural';
}

function classAcceptable(row, kind, input = {}) {
  return Boolean(row
    && typeof row.ListingKey === 'string'
    && row.ListingKey.trim()
    && row.StandardStatus === 'Active'
    && acceptedTransactions(input).includes(row.TransactionType)
    && row.InternetEntireListingDisplayYN === true
    && !isExpiredRecord(row)
    && typeof row.ListOfficeName === 'string'
    && row.ListOfficeName.trim()
    && matchesClass(row, kind));
}

export async function searchActiveClass(kind, input = {}, options = {}) {
  const key = listingCacheKey({ ...input, asset: kind }, options, 'class-' + kind);
  return withListingCache(key, options, () => searchActiveClassUncached(kind, input, options));
}

async function searchActiveClassUncached(kind, input = {}, { env = process.env, fetchImpl = fetch, now = Date.now() } = {}) {
  if (preflightFixturesEnabled(env)) {
    const result = preflightSearch({ ...input, city: input.city || 'All Ontario', asset: kind === 'commercial' ? 'commercial' : 'farm' });
    const listings = (result.listings || []).filter(card => {
      const type = String(card.propertyType || '');
      if (kind === 'commercial') return type === 'Commercial' || type.startsWith('Commercial');
      return type === 'Farm' || type === 'Land' || type === 'Vacant Land';
    });
    return { ...result, listings, count: listings.length, live: listings.length > 0, feedMatchCount: listings.length, reason: listings.length ? 'ok' : 'empty' };
  }
  if (!idxToken(env)) return activeListingsUnavailable('missing_idx_token');
  try {
    const requestUrl = classListingRequestUrl(kind, input);
    const { payload, fetchedAt } = await loadFeedHealed(requestUrl, { env, fetchImpl, now });
    const listings = [];
    const seen = new Set();
    for (const row of payload.value) {
      if (!classAcceptable(row, kind, input) || seen.has(row.ListingKey)) continue;
      seen.add(row.ListingKey);
      listings.push(publicActiveListing(row));
    }
    const feedMatchCount = Number.isSafeInteger(payload['@odata.count']) ? payload['@odata.count'] : null;
    const rawLength = payload.value.length;
    return {
      available: true,
      live: listings.length > 0,
      count: listings.length,
      listings,
      listing: null,
      refreshedAt: fetchedAt,
      capped: rawLength >= ACTIVE_LISTING_CAP || (feedMatchCount != null && feedMatchCount > listings.length),
      feedMatchCount,
      reason: listings.length ? 'ok' : 'empty',
      error: null,
    };
  } catch (error) {
    const unavailable = activeListingsUnavailable(error instanceof VowError && error.status === 400 ? 'invalid' : 'upstream');
    if (error instanceof VowError && error.status === 400) unavailable.error = error.message;
    return unavailable;
  }
}

const SHORE_CITIES = ['Lambton Shores', 'Bluewater', 'Grand Bend', 'Bayfield'];

export function cityCountRequestUrl(name) {
  if (!/^[A-Za-z][A-Za-z .'-]{0,40}$/.test(name)) throw new VowError(400, 'Unsupported count.');
  const params = new URLSearchParams();
  params.set('$filter', "City eq '" + quote(name) + "' and StandardStatus eq 'Active' and TransactionType eq 'For Sale' and InternetEntireListingDisplayYN eq true");
  params.set('$select', 'City');
  params.set('$top', '1');
  params.set('$count', 'true');
  return AMPRE_PROPERTY_URL + '?' + odataQueryString(params);
}

export function typeCountRequestUrl(field, name) {
  if (field !== 'PropertyType' && field !== 'PropertySubType') throw new VowError(400, 'Unsupported count.');
  if (!/^[A-Za-z][A-Za-z0-9 &'()-]{0,40}$/.test(name)) throw new VowError(400, 'Unsupported count.');
  const params = new URLSearchParams();
  params.set('$filter', field + " eq '" + quote(name) + "' and StandardStatus eq 'Active' and TransactionType eq 'For Sale' and InternetEntireListingDisplayYN eq true");
  params.set('$select', field);
  params.set('$top', '1');
  params.set('$count', 'true');
  return AMPRE_PROPERTY_URL + '?' + odataQueryString(params);
}

export function countFromPayload(payload) {
  const count = payload && payload['@odata.count'];
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}

export async function aggregateMatchCount(kind, scope = {}, { env = process.env, fetchImpl = fetch } = {}) {
  if (kind !== 'residential' && kind !== 'commercial' && kind !== 'farm') return null;
  if (!idxToken(env)) return null;
  const filters = [
    kind === 'commercial' ? COMMERCIAL_FILTER : kind === 'farm' ? FARM_FILTER : residentialFilter(),
    "StandardStatus eq 'Active'",
    kind === 'commercial' ? transactionClause({ transactions: ['sale', 'lease', 'sale-or-lease'] }) : "TransactionType eq 'For Sale'",
    'InternetEntireListingDisplayYN eq true',
  ];
  const city = typeof scope.city === 'string' ? scope.city.trim() : '';
  if (city) {
    if (!/^[A-Za-z][A-Za-z .'-]{0,40}$/.test(city)) return null;
    filters.push(cityOr([city], scope.cityPrefix === true));
  }
  const community = typeof scope.community === 'string' ? scope.community.trim() : '';
  if (community) {
    if (!/^[A-Za-z][A-Za-z .'-]{0,40}$/.test(community)) return null;
    filters.push("CityRegion eq '" + quote(community) + "'");
  }
  const params = new URLSearchParams();
  params.set('$filter', filters.join(' and '));
  params.set('$select', 'ListingKey');
  params.set('$top', '1');
  params.set('$count', 'true');
  try {
    const response = await fetchImpl(AMPRE_PROPERTY_URL + '?' + odataQueryString(params), {
      headers: { Authorization: 'Bearer ' + idxToken(env), Accept: 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const payload = await response.json();
    if (payload && typeof payload === 'object') delete payload.value;
    return countFromPayload(payload);
  } catch {
    return null;
  }
}

export async function activeTypeCounts({ env = process.env, fetchImpl = fetch } = {}) {
  if (!idxToken(env)) return { available: false, live: false, reason: 'missing_idx_token', types: [] };
  const token = idxToken(env);
  const types = await Promise.all(TYPE_PROBES.map(async ([field, name]) => {
    try {
      const response = await fetchImpl(typeCountRequestUrl(field, name), {
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      });
      if (!response?.ok) {
        logIdxFailure(response.status, null, token);
        return { field, name, count: null };
      }
      let payload = null;
      try { payload = await response.json(); } catch { payload = null; }
      return { field, name, count: countFromPayload(payload) };
    } catch {
      return { field, name, count: null };
    }
  }));
  types.sort((a, b) => a.field.localeCompare(b.field) || a.name.localeCompare(b.name));
  const any = types.some(row => row.count > 0);
  return { available: true, live: any, reason: any ? 'ok' : 'empty', types };
}

export async function activeAreaCounts({ env = process.env, fetchImpl = fetch, names = SHORE_CITIES } = {}) {
  if (!idxToken(env)) return { available: false, live: false, reason: 'missing_idx_token', areas: [] };
  const token = idxToken(env);
  const areas = await Promise.all(names.map(async name => {
    try {
      const response = await fetchImpl(cityCountRequestUrl(name), {
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      });
      if (!response?.ok) {
        logIdxFailure(response.status, null, token);
        return { name, count: null };
      }
      let payload = null;
      try { payload = await response.json(); } catch { payload = null; }
      return { name, count: countFromPayload(payload) };
    } catch {
      return { name, count: null };
    }
  }));
  const any = areas.some(row => row.count > 0);
  return { available: true, live: any, reason: any ? 'ok' : 'empty', areas };
}

function foundListing(row, fetchedAt, extras = {}) {
  const listing = { ...publicActiveListing(row), rooms: extras.rooms || [], openHouses: extras.openHouses || [] };
  return {
    available: true,
    live: true,
    count: 1,
    listings: [listing],
    listing,
    refreshedAt: fetchedAt,
    capped: false,
    feedMatchCount: null,
    reason: 'ok',
    error: null,
  };
}

function logDetailSelectFallback(message, token) {
  let text = typeof message === 'string' ? message.replace(/[\r\n]+/g, ' ').slice(0, 180) : '';
  if (token && text.includes(token)) text = '';
  console.error(JSON.stringify({ source: 'ampre-detail-select', message: text }));
}

function odataErrorMessage(payload) {
  const error = payload && typeof payload.error === 'object' ? payload.error : null;
  return error && typeof error.message === 'string' ? error.message : '';
}

async function readDetailPayloadHealed(requestUrl, options = {}) {
  let current = applyCachedSelect(requestUrl);
  let loaded = await readDetailPayload(current, options);
  for (let retry = 0; retry < 5; retry++) {
    const bad = loaded.ok ? '' : (loaded.status === 400 ? undefinedSelectProperty(loaded.message) : '');
    if (!bad) return loaded;
    strippedSelectFields.add(bad);
    const stripped = selectWithoutStripped(selectFromUrl(current));
    current = replaceSelect(current, retry === 4 || !stripped ? PROVEN_BASE_SELECT : stripped);
    loaded = await readDetailPayload(current, options);
  }
  if (!loaded.ok && loaded.status === 400 && undefinedSelectProperty(loaded.message)) {
    return readDetailPayload(replaceSelect(current, PROVEN_BASE_SELECT), options);
  }
  return loaded;
}

async function readDetailPayload(requestUrl, { env, fetchImpl = fetch, now = Date.now() } = {}) {
  const token = idxToken(env);
  let url;
  try { url = new URL(requestUrl); }
  catch { return { ok: false, status: 0, message: '' }; }
  if (url.protocol !== 'https:' || url.hostname !== 'query.ampre.ca' || !propertyPathAllowed(url.pathname) || url.username || url.password || url.hash)
    return { ok: false, status: 0, message: '' };
  let response;
  try {
    response = await fetchImpl(requestUrl, {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    return { ok: false, status: 0, message: '' };
  }
  let payload = null;
  try { payload = await response.json(); } catch { payload = null; }
  if (!response?.ok) return { ok: false, status: response?.status || 0, message: odataErrorMessage(payload), payload };
  try {
    const fetchedAt = fetchedAtFrom(response, now);
    assertFeedFresh(fetchedAt, now);
    const rows = rowsFromPayload(payload);
    if (!rows) return { ok: false, status: response.status, message: '' };
    return { ok: true, status: response.status, payload: Array.isArray(payload?.value) ? payload : { ...payload, value: rows }, fetchedAt };
  } catch {
    return { ok: false, status: response.status, message: '' };
  }
}

function relatedPathAllowed(pathname, resource) {
  let path = pathname;
  try { path = decodeURIComponent(pathname); } catch { return false; }
  return path === '/odata/' + resource;
}

async function fetchRelatedRows(resource, key, { env = process.env, fetchImpl = fetch } = {}) {
  const id = String(key || '');
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id) || !idxToken(env)) return [];
  const params = new URLSearchParams();
  params.set('$filter', "ListingKey eq '" + id + "'");
  params.set('$top', resource === 'PropertyRooms' ? '40' : '12');
  const requestUrl = 'https://query.ampre.ca/odata/' + resource + '?' + odataQueryString(params);
  let url;
  try { url = new URL(requestUrl); }
  catch { return []; }
  if (url.protocol !== 'https:' || url.hostname !== 'query.ampre.ca' || !relatedPathAllowed(url.pathname, resource)) return [];
  try {
    const response = await fetchImpl(requestUrl, {
      headers: { Authorization: 'Bearer ' + idxToken(env), Accept: 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response?.ok) return [];
    const payload = await response.json();
    return Array.isArray(payload?.value) ? payload.value : [];
  } catch {
    return [];
  }
}

export async function fetchListingRooms(key, options = {}) {
  if (preflightFixturesEnabled(options.env || process.env)) return preflightRooms(key);
  return mapListingRooms(await fetchRelatedRows('PropertyRooms', key, options));
}

async function keepOpenHouseListings(listings, { env = process.env, fetchImpl = fetch, now = Date.now() } = {}) {
  if (!listings.length) return listings;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
  const params = new URLSearchParams();
  params.set('$filter', 'OpenHouseDate ge ' + today);
  params.set('$select', 'ListingKey,OpenHouseDate');
  params.set('$top', '200');
  const requestUrl = AMPRE_OPEN_HOUSE_URL + '?' + odataQueryString(params);
  let url;
  try { url = new URL(requestUrl); }
  catch { return []; }
  if (url.protocol !== 'https:' || url.hostname !== 'query.ampre.ca' || !relatedPathAllowed(url.pathname, 'OpenHouse')) return [];
  try {
    const response = await fetchImpl(requestUrl, {
      headers: { Authorization: 'Bearer ' + idxToken(env), Accept: 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response?.ok) return [];
    const payload = await response.json();
    const keys = new Set((Array.isArray(payload?.value) ? payload.value : []).map(row => row && row.ListingKey).filter(key => typeof key === 'string'));
    return listings.filter(card => keys.has(card.id)).map(card => ({ ...card, openHouse: true }));
  } catch {
    return [];
  }
}

export async function fetchListingOpenHouses(key, options = {}) {
  if (preflightFixturesEnabled(options.env || process.env)) return preflightOpenHouses(key);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(options.now ? new Date(options.now) : new Date());
  return mapOpenHouses(await fetchRelatedRows('OpenHouse', key, options), today);
}

async function detailExtras(key, options) {
  const [rooms, openHouses] = await Promise.all([
    fetchListingRooms(key, options),
    fetchListingOpenHouses(key, options),
  ]);
  return { rooms, openHouses };
}

function withheldListing(fetchedAt) {
  return {
    available: true,
    live: false,
    count: 0,
    listings: [],
    listing: null,
    refreshedAt: fetchedAt,
    capped: false,
    feedMatchCount: null,
    reason: 'withheld',
    error: 'That listing is not available. Rows without listing-brokerage attribution are not shown.',
  };
}

export async function getActiveResidentialListing(key, options = {}) {
  const id = String(key || '');
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return { ...activeListingsUnavailable('invalid'), listing: null };
  if (preflightFixturesEnabled(options.env || process.env)) return preflightListing(id);
  if (!idxToken(options.env || process.env)) return { ...activeListingsUnavailable('missing_idx_token'), listing: null };
  const token = idxToken(options.env || process.env);
  let reached = false;
  for (const select of [DETAIL_SELECT, SELECT]) {
    const urls = [];
    try { urls.push(listingEntityRequestUrl(id, select)); } catch { return { ...activeListingsUnavailable('invalid'), listing: null }; }
    if (select === SELECT) urls.push(AMPRE_PROPERTY_URL + "('" + id + "')");
    try {
      const params = activeListingQuery({}, id);
      params.set('$select', select);
      urls.push(AMPRE_PROPERTY_URL + '?' + odataQueryString(params));
    } catch { /* the entity lookup can still succeed */ }
    let selectRejected = false;
    for (const requestUrl of urls) {
      const loaded = await readDetailPayloadHealed(requestUrl, {
        env: options.env,
        fetchImpl: options.fetchImpl,
        now: options.now,
      });
      if (!loaded.ok) {
        if (select === DETAIL_SELECT && loaded.status === 400 && detailSelectRejected(loaded.message)) {
          logDetailSelectFallback(loaded.message, token);
          selectRejected = true;
          break;
        }
        continue;
      }
      reached = true;
      const rows = Array.isArray(loaded.payload.value) ? loaded.payload.value : [];
      const row = rows.find(item => matchesRequestedKey(item, id) && displayable(item) && (item.TransactionType === 'For Sale' || leaseRow(item)));
      if (row) return foundListing(row, loaded.fetchedAt, await detailExtras(id, options));
      if (rows.some(item => matchesRequestedKey(item, id))) return withheldListing(loaded.fetchedAt);
    }
    if (selectRejected) continue;
  }
  if (!reached) return { ...activeListingsUnavailable('upstream'), listing: null };
  return withheldListing(null);
}

export const getActiveListing = getActiveResidentialListing;
