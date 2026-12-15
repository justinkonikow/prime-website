import { mapSoldRecord } from './vow-data.mjs';
import { isExpiredRecord } from './public-display.mjs';
import {
  MEMBER_RESIDENTIAL_TYPES, VowError, rowInSoldMarket, rowMatchesSoldFilters, soldFeedQuery, soldSearchFilters,
} from './vow-client.mjs';
import { FIXTURE_AS_OF, buildSoldFixture } from './sold-fixtures.mjs';
import { assertFeedFresh, INQUIRY_LISTING_CAP } from './vow-policy.mjs';

export const UI_PAGE_SIZE = 24;
export const FEED_PAGE_SIZE = 100;
export const MEMBER_CMA_CEILING = 5000;
export const INQUIRY_CAP = INQUIRY_LISTING_CAP;
export const MAX_FEED_REQUESTS = 80;

// Why a 90-day London search previously came back as 24 rows.
export const SOLD_UNDERFETCH = {
  firstPageShown: 24,
  uiPageSize: UI_PAGE_SIZE,
  consumerInquiryCap: 100,
  feedPageSize: FEED_PAGE_SIZE,
  reason: 'The previous sold search always requested limit=24. That number is the on-screen page size, not the feed maximum. A full page was also treated as the end of the search when the provider omitted @odata.nextLink. PropTx agreement 6.3(b) limits one inquiry to 100 listings. This member search retrieves at most 100 rows for an inquiry and shows 24 per page. It does not offer a bulk export.',
};

const SORTS = {
  'sold-desc': (a, b) => (b.soldDate || '').localeCompare(a.soldDate || '') || a.id.localeCompare(b.id),
  'sold-asc': (a, b) => (a.soldDate || '').localeCompare(b.soldDate || '') || a.id.localeCompare(b.id),
  'price-desc': (a, b) => (b.soldPrice ?? -Infinity) - (a.soldPrice ?? -Infinity) || a.id.localeCompare(b.id),
  'price-asc': (a, b) => (a.soldPrice ?? Infinity) - (b.soldPrice ?? Infinity) || a.id.localeCompare(b.id),
  'beds-desc': (a, b) => (b.beds ?? -Infinity) - (a.beds ?? -Infinity) || a.id.localeCompare(b.id),
  'dom-asc': (a, b) => (a.daysOnMarket ?? Infinity) - (b.daysOnMarket ?? Infinity) || a.id.localeCompare(b.id),
};

export function addIsoDays(iso, days) {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function torontoToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function whole(value, label, max) {
  if (value === undefined || value === null || value === '') return undefined;
  if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(String(value)))
    throw new VowError(400, 'Choose a whole ' + label + '.');
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0 || number > max) throw new VowError(400, 'Choose a whole ' + label + '.');
  return number;
}

export function parseMemberSoldQuery(input = {}, { today = FIXTURE_AS_OF } = {}) {
  const city = typeof input.city === 'string' ? input.city.trim() : '';
  if (!city || city.length > 100 || /[\x00-\x1f]/.test(city)) throw new VowError(400, 'Choose a city for your sold search.');
  const preset = input.preset === undefined || input.preset === '' ? '90' : String(input.preset);
  let soldFrom = input.soldFrom || '';
  let soldTo = input.soldTo || '';
  if (preset === 'all') {
    soldFrom = '';
    soldTo = '';
  } else if (preset === '30' || preset === '90' || preset === '365') {
    soldTo = today;
    soldFrom = addIsoDays(today, -Number(preset));
  } else if (preset !== 'custom') {
    throw new VowError(400, 'Choose a sold-date range.');
  }
  const filters = soldSearchFilters({
    soldFrom, soldTo,
    propertyType: input.propertyType || '',
    minSoldPrice: input.minPrice || input.minSoldPrice || '',
    maxSoldPrice: input.maxPrice || input.maxSoldPrice || '',
    minBeds: input.minBeds || '',
    maxBeds: input.maxBeds || '',
  });
  const minBaths = whole(input.minBaths, 'bathroom count', 20);
  const maxBaths = whole(input.maxBaths, 'bathroom count', 20);
  if (minBaths !== undefined && maxBaths !== undefined && minBaths > maxBaths)
    throw new VowError(400, 'Minimum bathroom count must not exceed maximum bathroom count.');
  const page = input.page === undefined || input.page === '' ? 1 : Number(input.page);
  if (!Number.isInteger(page) || page < 1 || page > 500) throw new VowError(400, 'Invalid sold-search page.');
  const sort = input.sort && input.sort !== '' ? String(input.sort) : 'sold-desc';
  if (!Object.hasOwn(SORTS, sort)) throw new VowError(400, 'Choose a supported sort.');
  return { city, filters, minBaths, maxBaths, page, sort, preset, today };
}

export function assertMemberSession(session, now, city) {
  const member = session && session.role === 'agent' && session.purpose === 'residential-consumer-service';
  const reviewer = session && session.role === 'reviewer' && session.purpose === 'compliance-review';
  const inactive = !session || !Number.isFinite(session.lastActivityAt) || session.lastActivityAt + 60 * 60 * 1000 <= now;
  if (!session || inactive || (!member && !reviewer) || !Number.isFinite(session.expiresAt) || session.expiresAt <= now || !Array.isArray(session.cities))
    throw new VowError(401, 'Please sign in with a verified member account.');
  const wanted = city.trim().toLowerCase();
  if (!session.cities.some(value => String(value).trim().toLowerCase() === wanted))
    throw new VowError(403, 'This account is not authorized for that municipality.');
}

function finiteCoordinate(value, min, max) {
  // reportedNumber rejects negatives, so longitude cannot use it.
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) return null;
  return value;
}
function bathsAllowed(baths, min, max) {
  if (min === undefined && max === undefined) return true;
  if (baths === null) return false;
  return (min === undefined || baths >= min) && (max === undefined || baths <= max);
}

export function classifySoldRow(row, city, filters, baths = {}) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return { keep: false, reason: 'other' };
  if (isExpiredRecord(row)) return { keep: false, reason: 'other' };
  if (row.TransactionType !== 'For Sale') return { keep: false, reason: 'rental' };
  if (!rowInSoldMarket(row, city)) return { keep: false, reason: 'outOfMarket' };
  if (!MEMBER_RESIDENTIAL_TYPES.includes(row.PropertyType)) return { keep: false, reason: 'nonResidential' };
  if (!rowMatchesSoldFilters(row, filters)) return { keep: false, reason: 'filters' };
  if (row.InternetEntireListingDisplayYN !== true) return { keep: false, reason: 'permission' };
  if (typeof row.ListOfficeName !== 'string' || !row.ListOfficeName.trim()) return { keep: false, reason: 'attribution' };
  const mapped = mapSoldRecord(row);
  if (!mapped) return { keep: false, reason: 'other' };
  if (!bathsAllowed(mapped.baths, baths.minBaths, baths.maxBaths)) return { keep: false, reason: 'filters' };
  const lat = finiteCoordinate(row.Latitude, -90, 90);
  const lng = finiteCoordinate(row.Longitude, -180, 180);
  const coordinates = mapped.address && lat !== null && lng !== null ? { lat, lng } : null;
  return { keep: true, listing: { ...mapped, coordinates } };
}

export async function walkSoldFeed(fetchPage, { pageSize = FEED_PAGE_SIZE, ceiling = MEMBER_CMA_CEILING } = {}) {
  const rows = [];
  const seen = new Set();
  let count = null;
  let offset = 0;
  let requests = 0;
  while (rows.length < ceiling && requests < MAX_FEED_REQUESTS) {
    requests += 1;
    const top = Math.min(pageSize, ceiling - rows.length);
    const page = await fetchPage({ top, skip: offset, includeCount: offset === 0 });
    if (!page || !Array.isArray(page.value) || page.value.length > top)
      throw new VowError(502, 'Sold search returned an invalid response.');
    if (offset === 0 && Number.isSafeInteger(page.count) && page.count >= page.value.length) count = page.count;
    if (!page.value.length) break;
    for (const row of page.value) {
      const key = row && typeof row.ListingKey === 'string' ? row.ListingKey : '';
      if (!key || seen.has(key)) throw new VowError(502, 'Sold search returned a repeated or unreadable row. This page was discarded.');
      seen.add(key);
      rows.push(row);
    }
    offset += page.value.length;
    // A full page is not the end of the feed. Absence of @odata.nextLink
    // used to stop the old client after the first 24 rows.
    if (page.value.length < top) break;
    if (count !== null && offset >= count) break;
  }
  return {
    rows, count, requests,
    truncated: rows.length >= ceiling && (count === null || count > rows.length),
  };
}

export function createFixtureSoldFeed(rows = buildSoldFixture()) {
  return async function fetchPage({ city, filters, top, skip, includeCount, now }) {
    const matched = rows.filter(row =>
      row && row.MlsStatus === 'Sold' && row.TransactionType === 'For Sale' &&
      row.InternetEntireListingDisplayYN === true &&
      MEMBER_RESIDENTIAL_TYPES.includes(row.PropertyType) &&
      rowInSoldMarket(row, city) && rowMatchesSoldFilters(row, filters));
    matched.sort((a, b) => String(b.CloseDate || '').localeCompare(String(a.CloseDate || '')) || String(a.ListingKey).localeCompare(String(b.ListingKey)));
    return {
      value: matched.slice(skip, skip + top),
      count: includeCount ? matched.length : null,
      fetchedAt: Number.isFinite(now) ? now : Date.now(),
    };
  };
}

function withCoordinates(query) {
  return query.replace(/(\$select=)([^&]*)/, (match, key, value) => {
    const decoded = decodeURIComponent(value);
    if (decoded.includes('Latitude')) return match;
    return key + encodeURIComponent(decoded + ',Latitude,Longitude');
  });
}

export function createAmpreSoldFeed({ env = process.env, fetchImpl = fetch } = {}) {
  if (env.VOW_MEMBER_DISPLAY_APPROVED !== '1' || !env.TREB_VOW_TOKEN)
    throw new VowError(503, 'Member sold search is not approved for the live feed.');
  let url;
  try { url = new URL(env.TREB_VOW_BASE_URL || 'https://query.ampre.ca/odata'); }
  catch { throw new VowError(503, 'Sold search is unavailable.'); }
  if (url.protocol !== 'https:' || url.hostname !== 'query.ampre.ca' || url.pathname.replace(/\/$/, '') !== '/odata' ||
      url.username || url.password || url.search || url.hash)
    throw new VowError(503, 'Sold search is unavailable.');
  const base = url.origin + '/odata';
  return async function fetchPage({ city, filters, top, skip, includeCount, now = Date.now() }) {
    const query = withCoordinates(soldFeedQuery(city, top, skip, true, filters) + (includeCount ? '&$count=true' : ''));
    let response;
    try {
      response = await fetchImpl(base + '/Property?' + query, {
        headers: { Authorization: 'Bearer ' + env.TREB_VOW_TOKEN, Accept: 'application/json' },
        redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new VowError(502, 'Sold search is temporarily unavailable.');
    }
    if (!response.ok) throw new VowError(502, 'Sold search is temporarily unavailable.');
    const fetchedAt = soldStamp(response, now);
    let payload;
    try { payload = await response.json(); }
    catch { throw new VowError(502, 'Sold search returned an invalid response.'); }
    if (!Array.isArray(payload?.value) || payload.value.length > top)
      throw new VowError(502, 'Sold search returned an invalid response.');
    const count = Number.isSafeInteger(payload['@odata.count']) ? payload['@odata.count'] : null;
    return { value: payload.value, count, fetchedAt };
  };
}

function soldStamp(response, now) {
  const headerDate = Date.parse(response.headers?.get?.('date') || '');
  if (!Number.isFinite(headerDate) || headerDate > now + 2 * 60 * 1000)
    throw new VowError(503, 'Sold data is older than 24 hours and is not shown.');
  const fetchedAt = Math.min(headerDate, now);
  assertFeedFresh(fetchedAt, now);
  return fetchedAt;
}

export function soldFeedForEnv(env = process.env, fetchImpl = fetch) {
  const liveRequested = env.SOLD_SEARCH_SOURCE === 'live' || (env.TREB_VOW_TOKEN && env.SOLD_SEARCH_SOURCE !== 'fixture');
  if (liveRequested) return { mode: 'live', today: torontoToday(), fetchPage: createAmpreSoldFeed({ env, fetchImpl }) };
  return { mode: 'fixture', today: FIXTURE_AS_OF, fetchPage: createFixtureSoldFeed() };
}

export async function searchMemberSold(input, { session, now = Date.now(), fetchPage, today, refreshedAt } = {}) {
  if (!session) throw new VowError(401, 'Please sign in with a verified member account.');
  const parsed = parseMemberSoldQuery(input, { today: today || FIXTURE_AS_OF });
  assertMemberSession(session, now, parsed.city);
  if (refreshedAt !== undefined) assertFeedFresh(refreshedAt, now);
  if (typeof fetchPage !== 'function') throw new VowError(503, 'Sold search is unavailable.');
  const stamps = [];
  const walked = await walkSoldFeed(async page => {
    const result = await fetchPage({ ...page, city: parsed.city, filters: parsed.filters, now });
    if (!result || !Number.isFinite(result.fetchedAt)) throw new VowError(503, 'Sold data is older than 24 hours and is not shown.');
    assertFeedFresh(result.fetchedAt, now);
    stamps.push(result.fetchedAt);
    return result;
  }, { ceiling: INQUIRY_CAP });
  const stamp = Math.min(...stamps);
  const withheld = { rental: 0, permission: 0, attribution: 0, outOfMarket: 0, nonResidential: 0, filters: 0, other: 0 };
  const displayable = [];
  for (const row of walked.rows) {
    const result = classifySoldRow(row, parsed.city, parsed.filters, { minBaths: parsed.minBaths, maxBaths: parsed.maxBaths });
    if (!result.keep) {
      withheld[result.reason] = (withheld[result.reason] || 0) + 1;
      continue;
    }
    displayable.push(result.listing);
  }
  displayable.sort(SORTS[parsed.sort]);
  const start = (parsed.page - 1) * UI_PAGE_SIZE;
  return {
    city: parsed.city,
    preset: parsed.preset,
    filters: parsed.filters,
    minBaths: parsed.minBaths ?? null,
    maxBaths: parsed.maxBaths ?? null,
    sort: parsed.sort,
    page: parsed.page,
    pageSize: UI_PAGE_SIZE,
    listings: displayable.slice(start, start + UI_PAGE_SIZE),
    displayable: displayable,
    displayableCount: displayable.length,
    feedMatchCount: walked.count,
    withheld,
    pageCount: Math.max(1, Math.ceil(displayable.length / UI_PAGE_SIZE)),
    hasNext: start + UI_PAGE_SIZE < displayable.length,
    truncated: walked.truncated,
    inquiryCap: INQUIRY_CAP,
    capped: walked.truncated,
    requests: walked.requests,
    today: parsed.today,
    refreshedAt: stamp,
    coverage: 'Rows returned for this member search. This is not a complete inventory of every sale.',
  };
}

function csvCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  if (/[",\r\n]/.test(text)) return '"' + text.replaceAll('"', '""') + '"';
  return text;
}

export function soldToCsv(listings) {
  const header = ['Address', 'City', 'Sold price', 'List price', 'Sold date', 'Beds', 'Baths', 'Days on market', 'Property type', 'Listing brokerage', 'Listing agent', 'Sold to list percent'];
  const lines = [header.join(',')];
  for (const listing of listings) {
    lines.push([
      listing.address, listing.city, listing.soldPrice, listing.listPrice, listing.soldDate,
      listing.beds, listing.baths, listing.daysOnMarket, listing.propertyType,
      listing.listOfficeName, listing.listAgentName, listing.soldToListPercent,
    ].map(csvCell).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}

export function formatCad(value) {
  if (value === null || value === undefined) return 'Price not reported';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}
