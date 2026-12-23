import { mapSoldRecord, reportedDate, reportedNumber } from './vow-data.mjs';

const SELECT = 'ListingKey,MlsStatus,TransactionType,UnparsedAddress,City,ClosePrice,ListPrice,CloseDate,DaysOnMarket,BedroomsTotal,BathroomsTotalInteger,PropertyType,ListOfficeName,ListAgentFullName,InternetEntireListingDisplayYN,InternetAddressDisplayYN,ListingContractDate';
// Grand Bend is a Lambton Shores community. Provider Field metadata and a
// bounded exact-community specimen verified CityRegion on 2026-10-26; the
// separately advertised CityRegionCode is not filterable by this feed token.
// Keep the community predicate: this alias must never broaden to all the city.
export function soldMarketScope(city) {
  const communities = {
    'grand bend': { municipality: 'Lambton Shores', community: 'Grand Bend' },
    // Municipal source and exact CityRegion feed specimen verified 2026-10-27.
    // Do not replace an Exeter request with all of South Huron.
    'exeter': { municipality: 'South Huron', community: 'Exeter' },
    bayfield: { municipality: 'Bluewater', community: 'Bayfield' },
  };
  return communities[city.trim().toLowerCase()] || { municipality: city.trim(), community: null };
}
export function rowInSoldMarket(row, city) {
  const scope = soldMarketScope(city);
  if (typeof row.City !== 'string') return false;
  const actual = row.City.trim().toLowerCase(), expected = scope.municipality.toLowerCase();
  return (actual === expected || actual.startsWith(expected + ' ')) &&
    (!scope.community || (typeof row.CityRegion === 'string' && row.CityRegion.trim().toLowerCase() === scope.community.toLowerCase()));
}
export function soldCityFilter(city) {
  const scope = soldMarketScope(city), escapedCity = scope.municipality.replace(/'/g, "''");
  const municipality = "(City eq '" + escapedCity + "' or startswith(City,'" + escapedCity + " '))";
  return scope.community ? '(' + municipality + " and CityRegion eq '" + scope.community.replace(/'/g, "''") + "')" : municipality;
}
export const MEMBER_RESIDENTIAL_TYPES = ['Residential','Residential Freehold','Residential Condo & Other'];
export function soldSearchFilters(criteria = {}) {
  const filters = {};
  for (const key of ['soldFrom','soldTo']) {
    const value = criteria[key];
    if (value === undefined || value === null || value === '') continue;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || reportedDate(value) !== value || value < '2003-01-01')
      throw new VowError(400, 'Choose valid sold dates from 2003 onward.');
    filters[key] = value;
  }
  if (filters.soldFrom && filters.soldTo && filters.soldFrom > filters.soldTo)
    throw new VowError(400, 'The first sold date must be on or before the last sold date.');
  const type = criteria.propertyType;
  if (type !== undefined && type !== null && type !== '') {
    if (!MEMBER_RESIDENTIAL_TYPES.includes(type)) throw new VowError(400, 'Choose a supported property category.');
    filters.propertyType = type;
  }
  for (const key of ['minSoldPrice','maxSoldPrice','minBeds','maxBeds']) {
    const value=criteria[key];
    if(value===undefined||value===null||value==='')continue;
    const beds=key.endsWith('Beds');
    if(!['string','number'].includes(typeof value)||!/^\d+$/.test(String(value))||
       !Number.isSafeInteger(Number(value))||Number(value)<(beds?0:1)||Number(value)>(beds?20:1000000000))
      throw new VowError(400,beds?'Choose a whole bedroom count from 0 to 20.':'Choose a whole sold price between $1 and $1 billion.');
    filters[key]=Number(value);
  }
  for(const [min,max,label] of [['minSoldPrice','maxSoldPrice','sold price'],['minBeds','maxBeds','bedroom count']])
    if(filters[min]!==undefined&&filters[max]!==undefined&&filters[min]>filters[max])
      throw new VowError(400,'Minimum '+label+' must not exceed maximum '+label+'.');
  return filters;
}
export function rowMatchesSoldFilters(row, filters) {
  const date = reportedDate(row.CloseDate);
  const price=reportedNumber(row.ClosePrice),beds=reportedNumber(row.BedroomsTotal);
  const inRange=(value,min,max)=> (min===undefined&&max===undefined)||
    (value!==null&&(min===undefined||value>=min)&&(max===undefined||value<=max));
  return (!filters.soldFrom || (date !== null && date >= filters.soldFrom)) &&
    (!filters.soldTo || (date !== null && date <= filters.soldTo)) &&
    (!filters.propertyType || row.PropertyType === filters.propertyType) &&
    inRange(price!==null&&price>0?price:null,filters.minSoldPrice,filters.maxSoldPrice) &&
    inRange(beds,filters.minBeds,filters.maxBeds);
}
export function soldFeedQuery(city, pageSize, offset = 0, residentialOnly = false, criteria = {}) {
  const filters = soldSearchFilters(criteria);
  const narrowing = [filters.soldFrom && 'CloseDate ge ' + filters.soldFrom, filters.soldTo && 'CloseDate le ' + filters.soldTo,
    filters.propertyType && "PropertyType eq '" + filters.propertyType + "'",
    ...[['minSoldPrice','ClosePrice','ge'],['maxSoldPrice','ClosePrice','le'],['minBeds','BedroomsTotal','ge'],['maxBeds','BedroomsTotal','le']].filter(([key])=>filters[key]!==undefined).map(([key,field,op])=>field+' '+op+' '+filters[key])].filter(Boolean);
  const filter = (residentialOnly ? '(' + MEMBER_RESIDENTIAL_TYPES.map(value => "PropertyType eq '"+value+"'").join(' or ') + ') and ' : '') + "MlsStatus eq 'Sold' and TransactionType eq 'For Sale' and InternetEntireListingDisplayYN eq true and ListingContractDate ge 2003-01-01 and " + soldCityFilter(city) + (narrowing.length ? ' and ' + narrowing.join(' and ') : '');
  // A sale date is not unique. Without a unique tie-breaker the provider can
  // reorder same-date sales between offset requests, skipping/repeating rows.
  // This stabilizes an unchanged dataset; it is not a snapshot across updates.
  const params = { '$filter': filter, '$select': SELECT + (soldMarketScope(city).community ? ',CityRegion' : ''), '$orderby': 'CloseDate desc,ListingKey asc', '$top': pageSize, '$skip': offset };
  return Object.entries(params).map(([key, value]) => key + '=' + encodeURIComponent(value)).join('&');
}
export class VowError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
// Server-only adapter; the mounted portal remains disabled without approval.
// resolveSession must read the persistent server account store, not a client
// supplied verified flag/header. Origin/scope approval remains a launch gate.
export function createVowClient({ resolveSession, enabled = false, env = process.env, fetchImpl = fetch, now = Date.now,
  accessMode = 'consumer', authorizeMemberContext }) {
  if (typeof resolveSession !== 'function') throw Error('A server session resolver is required');
  if (!['consumer','member'].includes(accessMode)) throw Error('Unknown VOW access mode');
  // Single-instance safeguard: rolling per-account budget across sessions and
  // municipalities. Stores timestamps only, never search terms or listing rows.
  const searchWindows = new Map();
  function admitSearch(accountId) {
    const time = now();
    for (const [id, attempts] of searchWindows) {
      const current = attempts.filter(at => time - at < 60000);
      if (current.length) searchWindows.set(id, current); else searchWindows.delete(id);
    }
    const attempts = searchWindows.get(accountId) || [];
    if (attempts.length >= 30 || (!searchWindows.has(accountId) && searchWindows.size >= 1000))
      throw new VowError(429, 'Too many searches. Please wait a minute, then search again.');
    attempts.push(time);searchWindows.set(accountId, attempts);
  }
  async function authorizedSession(request, criteria) {
    const session = await resolveSession(request);
    if (!session || session.verified !== true || typeof session.accountId !== 'string' || !session.accountId.trim() || session.revoked ||
        !Number.isFinite(session.expiresAt) || session.expiresAt <= now() ||
        !Number.isFinite(accessMode === 'member' ? session.memberAcknowledgedAt : session.termsAcceptedAt) ||
        (accessMode === 'member' ? session.memberAcknowledgedAt : session.termsAcceptedAt) <= 0 ||
        (accessMode === 'member' ? session.memberAcknowledgedAt : session.termsAcceptedAt) > now())
      throw new VowError(401, 'Please sign in with a verified account.');
    // A consumer licence cannot silently grant staff or commercial access.
    if (accessMode === 'consumer') {
      if ((session.role !== 'client' && session.role !== 'prime_agent') || !Array.isArray(session.permissions) || !session.permissions.includes('vow:consumer:sold'))
        throw new VowError(403, 'This account does not have approved sold-search access.');
    } else {
      // Separate Member/device use under agreement3.2/4.1. A staff session
      // alone is insufficient: server-owned current entitlement and a scoped
      // residential consumer-service context must authorize every request.
      if (session.role !== 'agent' || !Array.isArray(session.permissions) || !session.permissions.includes('vow:member:residential-service') ||
          typeof authorizeMemberContext !== 'function' || await authorizeMemberContext(request,session,criteria) !== true)
        throw new VowError(403, 'This account or service context does not have approved Member access.');
    }
    return session;
  }
  return {
    async searchSold(request, criteria = {}) {
      if (!enabled) throw new VowError(503, 'Sold search is awaiting portal approval.');
      const session = await authorizedSession(request, criteria);
      const city = typeof criteria.city === 'string' ? criteria.city.trim() : '';
      if (!city || city.length > 100 || /[\x00-\x1f]/.test(city))
        throw new VowError(400, 'Choose a city for your sold search.');
      const filters = soldSearchFilters(criteria);
      const page = criteria.page === undefined ? 1 : Number(criteria.page);
      const limit = criteria.limit === undefined ? 24 : Number(criteria.limit);
      if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50 || (page - 1) * limit >= 100)
        throw new VowError(400, 'Invalid sold-search page.');
      // Signed agreement 6.3(b): at most 100 listings per inquiry, including
      // pagination. Keep the final page inside that boundary.
      const offset = (page - 1) * limit;
      const pageSize = Math.min(limit, 100 - offset);
      const base = env.TREB_VOW_BASE_URL || 'https://query.ampre.ca/odata';
      let url;
      try { url = new URL(base); } catch { throw new VowError(503, 'Sold search is unavailable.'); }
      if (url.protocol !== 'https:' || url.hostname !== 'query.ampre.ca' || url.pathname.replace(/\/$/, '') !== '/odata' ||
          url.username || url.password || url.search || url.hash || !env.TREB_VOW_TOKEN)
        throw new VowError(503, 'Sold search is unavailable.');
      admitSearch(session.accountId);
      // The provider also uses City values with a space-delimited area suffix
      // (for example, a municipality and its district). Exact municipality
      // equality returned no London sales even though permitted London-area
      // sold rows exist. Keep the suffix boundary so a different city that
      // merely begins with the same letters is not included.
      // AMPRE does not accept '+' for OData spaces.
      const signal = AbortSignal.timeout(20000);
      const rawRows = [], seenKeys = new Set();
      let hasContinuation = false;
      let matchingCount = null;
      const incomplete = () => new VowError(502, 'Sold search returned an incomplete page. Narrow your search or try again.');
      // Fill only this UI page using our own scoped offset queries. The
      // provider continuation URL is never requested or used as query input.
      // Providers that ignore offsets/repeat rows fail closed instead.
      for (let attempt = 0; attempt < 5; attempt++) {
        const remaining = pageSize - rawRows.length;
        const query = soldFeedQuery(city, remaining, offset + rawRows.length, accessMode === 'member', filters) + (attempt === 0 ? '&$count=true' : '');
        let response;
        try {
          signal.throwIfAborted();
          response = await fetchImpl(base.replace(/\/$/, '') + '/Property?' + query, {
            headers: { Authorization: 'Bearer ' + env.TREB_VOW_TOKEN, Accept: 'application/json' },
            redirect: 'error', cache: 'no-store', signal,
          });
        } catch { throw new VowError(502, 'Sold search is temporarily unavailable.'); }
        if (!response.ok) throw new VowError(502, 'Sold search is temporarily unavailable.');
        let payload;
        try { payload = await response.json(); signal.throwIfAborted(); }
        catch { throw new VowError(502, 'Sold search returned an invalid response.'); }
        if (!Array.isArray(payload?.value) || payload.value.length > remaining || payload.value.some(row =>
            !row || typeof row !== 'object' || Array.isArray(row) ||
            typeof row.ListingKey !== 'string' || !row.ListingKey.trim() || typeof row.MlsStatus !== 'string' || !row.MlsStatus.trim()))
          throw new VowError(502, 'Sold search returned an invalid response.');
        // Count is aggregate provider metadata, not displayable inventory or
        // permission to retrieve more than the existing inquiry limit.
        if (attempt === 0 && Number.isSafeInteger(payload['@odata.count']) &&
            payload['@odata.count'] >= offset + payload.value.length)
          matchingCount = payload['@odata.count'];
        hasContinuation = typeof payload['@odata.nextLink'] === 'string' && !!payload['@odata.nextLink'];
        if (hasContinuation && !payload.value.length) throw incomplete();
        for (const row of payload.value) {
          if (seenKeys.has(row.ListingKey)) throw incomplete();
          seenKeys.add(row.ListingKey);
          rawRows.push(row);
        }
        if (!hasContinuation || rawRows.length === pageSize) break;
        if (attempt === 4) throw incomplete();
      }
      // A provider filter is not proof that every returned row belongs to the
      // requested market. Recheck the same municipality/suffix boundary before
      // mapping either role's response; Member cases authorize that market only.
      // Transaction scope also needs a response-side check: a lease or unknown
      // transaction must not become a sale if the provider ignores its filter.
      const scopedRows = rawRows.filter(row => {
        return row.TransactionType === 'For Sale' && rowInSoldMarket(row, city) && rowMatchesSoldFilters(row, filters) &&
          (accessMode !== 'member' || MEMBER_RESIDENTIAL_TYPES.includes(row.PropertyType));
      });
      // Feed requests can outlive sign-out, password reset, permission removal
      // or the approved Member case. Recheck the persistent authority before
      // releasing any records, including after provider pagination finishes.
      const currentSession = await authorizedSession(request, criteria);
      if (currentSession.accountId !== session.accountId)
        throw new VowError(401, 'Please sign in again before searching.');
      const listings = scopedRows.map(mapSoldRecord).filter(Boolean);
      return { listings, page, limit, matchingCount, hasNext: offset + pageSize < 100 && hasContinuation,
        coverage: 'Results do not establish complete local inventory.' };
    },
  };
}
