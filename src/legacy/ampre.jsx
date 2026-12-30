import { propertyAssetClass } from "../lib/property-context.mjs";
// ============================================================
// TRREB AMPRE feed wrapper — IDX + VOW split
//
// AMPRE is TRREB's OData feed (RESO Data Dictionary 1.7+).
// Endpoint: https://query.ampre.ca/odata
//
// PropTx VOW Best Practices (May 2026) draws a hard line between IDX
// data (publicly displayable) and VOW data (sold prices, DOM, price
// history, archive — only visible to registered + ToU-agreed consumers).
//
// This file enforces that line at two layers:
//
//   1. **Transport.** Public hooks call `idxFetch(path)` which hits the
//      proxy's `/idx/*` route (IDX vendor token, no caller auth). Gated
//      hooks call `vowFetch(path)` which hits `/vow/*` and sends the
//      consumer's verified session as `X-Prime-Session`. The worker
//      refuses /vow/* requests without a session header.
//
//   2. **Field mapping.** `mapIdx()` strips VOW-only fields (DOM,
//      PreviousListPrice, OriginalListPrice, ClosePrice, CloseDate)
//      before the listing reaches the React tree. So even if a public
//      page accidentally reaches into raw, the VOW data isn't there.
//
// **CORS reality.** AMPRE does not return Access-Control-Allow-Origin
// for arbitrary browser origins, and you should never ship either JWT
// in client code anyway. Both flows go through the Cloudflare Worker
// in /proxy.
//
// Configure via localStorage or window.AMPRE_CONFIG:
//   prime_ampre_proxy  — proxy URL (e.g. https://prime-trreb-proxy.workers.dev)
//   prime_ampre_mode   — 'live' (try fetch) | 'mock' (skip network)
//   prime_ampre_token  — legacy direct-fetch VOW JWT (only if proxy unset;
//                         left intact for local dev / sandbox testing)
// ============================================================

const AMPRE_BASE = 'https://query.ampre.ca/odata';

// Legacy direct-fetch VOW JWT for local dev / sandbox testing when no
// proxy is configured. NEVER reach this code path in production — both
// the IDX and VOW tokens must live server-side on the worker.
const AMPRE_DEFAULT_TOKEN = '';

function ampreConfig() {
  const fromLs = (k, def) => {
    try { return localStorage.getItem(k) || def; } catch (e) { return def; }
  };
  return Object.assign({
    token: fromLs('prime_ampre_token', AMPRE_DEFAULT_TOKEN),
    // Default proxy: prod-deployed Cloudflare Worker. Operator can override in Tweaks.
    proxyUrl: fromLs('prime_ampre_proxy', 'https://prime-trreb-proxy.dark-tree-a5b4.workers.dev'),
    mode: fromLs('prime_ampre_mode', 'live'),
  }, window.AMPRE_CONFIG || {});
}

function setAmpreConfig(patch) {
  try {
    if ('token'   in patch) localStorage.setItem('prime_ampre_token', patch.token || '');
    if ('proxyUrl' in patch) localStorage.setItem('prime_ampre_proxy', patch.proxyUrl || '');
    if ('mode'    in patch) localStorage.setItem('prime_ampre_mode', patch.mode || 'live');
  } catch (e) {}
}

// Read the consumer's verified VOW session (set by VOW.jsx after the
// register → email-verify → ToU agreement flow). Returned as base64 for
// the X-Prime-Session header; null if no verified session exists.
function readVowSessionHeader() {
  try {
    const raw = localStorage.getItem('prime_vow_session');
    if (!raw) return null;
    const sess = JSON.parse(raw);
    if (!sess || sess.verified !== true || !sess.email) return null;
    // Minimal, stable subset. Keeps the header small + auditable.
    const minimal = { email: sess.email, verified: true, registeredAt: sess.registeredAt };
    return btoa(JSON.stringify(minimal));
  } catch (e) { return null; }
}

// ============================================================
// Fetch — IDX (public) + VOW (gated)
// ============================================================

function buildQs(params) {
  // AMPRE's OData parser rejects URLSearchParams output (encodes spaces
  // as '+' which AMPRE doesn't recognize inside $filter). Hand-roll with
  // encodeURIComponent so spaces become %20.
  return Object.entries(params)
    .filter(([_, v]) => v != null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
}

// IDX fetch — public, no consumer auth, IDX-scoped vendor token on the worker.
async function idxFetch(path, params = {}, {signal} = {}) {
  const cfg = ampreConfig();
  const qs = buildQs(params);
  let url, headers;
  if (cfg.proxyUrl) {
    url = `${cfg.proxyUrl.replace(/\/$/, '')}/idx${path}${qs ? '?' + qs : ''}`;
    headers = { Accept: 'application/json' };
  } else {
    // No-proxy fallback (sandbox / local dev). Same direct-to-AMPRE call;
    // CORS will fail in browsers, surfaced as 'cors-blocked' upstream.
    url = `${AMPRE_BASE}${path}${qs ? '?' + qs : ''}`;
    headers = { Accept: 'application/json', Authorization: 'Bearer ' + cfg.token };
  }
  const res = await fetch(url, { headers, signal });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`IDX ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

// VOW fetch — gated. Requires a verified consumer session. Throws if the
// caller is not signed in, so the React hooks never accidentally render
// VOW data to a public visitor.
async function vowFetch(path, params = {}) {
  const cfg = ampreConfig();
  const sessionHeader = readVowSessionHeader();
  if (cfg.proxyUrl && !sessionHeader) {
    // Hard fail before the network. PropTx Best Practices §22-23:
    // consumer identity + ToU agreement required BEFORE access.
    const err = new Error('VOW access requires a verified MLS® account. Sign in to view sold prices, days-on-market, and price history.');
    err.code = 'NO_SESSION';
    throw err;
  }
  const qs = buildQs(params);
  let url, headers;
  if (cfg.proxyUrl) {
    url = `${cfg.proxyUrl.replace(/\/$/, '')}/vow${path}${qs ? '?' + qs : ''}`;
    headers = { Accept: 'application/json', 'X-Prime-Session': sessionHeader };
  } else {
    // No-proxy direct fetch (sandbox). Still gate client-side so a
    // signed-out user never hits the network with the VOW token.
    if (!sessionHeader) {
      const err = new Error('VOW access requires a verified MLS® account.');
      err.code = 'NO_SESSION';
      throw err;
    }
    url = `${AMPRE_BASE}${path}${qs ? '?' + qs : ''}`;
    headers = { Accept: 'application/json', Authorization: 'Bearer ' + cfg.token };
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`VOW ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

// Back-compat: existing call sites continue to route through `ampreFetch`
// to the VOW path. New code should call `idxFetch` (public) or `vowFetch`
// (gated) explicitly.
async function ampreFetch(path, params = {}) {
  return vowFetch(path, params);
}

// ============================================================
// Field mapping — AMPRE/RESO record → PRIME listing shape used
// across Listings, Detail, VOW, HomeConsumer.
// ============================================================

function mapAmpre(p) {
  const street = [p.StreetNumber, p.StreetName, p.StreetSuffix]
    .filter(Boolean).join(' ').trim();
  const addr = (p.UnparsedAddress || street).split(',')[0].trim();
  const sqft = /sq(uare)?[ ._-]*(f(eet|oot)|ft)|sqft/i.test(p.LivingAreaUnits || p.AboveGradeFinishedAreaUnits || p.BuildingAreaUnits || '') ? (p.LivingArea ?? p.AboveGradeFinishedArea ?? p.BuildingAreaTotal ?? null) : null;
  const status = (() => {
    if (p.MlsStatus === 'New' || p.DaysOnMarket <= 7) return 'JUST LISTED';
    if (p.PreviousListPrice && p.PreviousListPrice > p.ListPrice) return 'PRICE CUT';
    return (p.StandardStatus || 'ACTIVE').toUpperCase();
  })();
  const lot = p.LotSizeDimensions
    || (p.LotSizeArea ? `${p.LotSizeArea} ${(p.LotSizeUnits || 'sqft').toLowerCase()}` : null);
  // Compute DaysOnMarket: prefer the explicit field, fall back to days since
  // OriginalEntryTimestamp. TRREB often leaves DaysOnMarket null in the feed
  // (it's part of the VOW-gated dataset).
  let dom = p.DaysOnMarket;
  if ((dom == null || dom < 0) && p.OriginalEntryTimestamp) {
    const computed = Math.round((Date.now() - new Date(p.OriginalEntryTimestamp).getTime()) / 86400000);
    if (computed >= 0 && computed < 365) dom = computed;
  }
  if (dom == null) dom = null;
  // PRIME detection — office name match OR known office key. Robust to TRREB
  // capitalization quirks ("PRIME Real Estate Brokerage" vs "Prime Real Estate Brokerage").
  const officeName = p.ListOfficeName || '';
  const isPrime = /prime real estate/i.test(officeName);
  // Asset class — four-track positioning (Residential / Commercial / Farm / Recreational)
  const assetClass = propertyAssetClass(p);
  return {
    id: p.ListingKey || p.ListingId,
    listingKey: p.ListingKey,
    mlsNumber: p.ListingId || p.ListingKey,
    addr,
    city: `${p.City || ''}${p.StateOrProvince ? ', ' + p.StateOrProvince : ''}`.trim().replace(/^,\s*/, ''),
    cityRaw: p.City,
    price: p.ListPrice ?? null,
    originalPrice: p.OriginalListPrice ?? p.ListPrice ?? null,
    previousPrice: p.PreviousListPrice || null,
    beds: p.BedroomsTotal ?? null,
    baths: p.BathroomsTotalInteger ?? null,
    sqft,
    lat: p.Latitude || null,
    lng: p.Longitude || null,
    status,
    standardStatus: p.StandardStatus,
    mlsStatus: p.MlsStatus,
    dom: dom,
    yearBuilt: p.YearBuilt || null,
    lot,
    propertyType: p.PropertySubType || p.PropertyType,
    transactionType: p.TransactionType,
    assetClass,
    isPrime,
    architectural: p.ArchitecturalStyle && p.ArchitecturalStyle.join ? p.ArchitecturalStyle.join(', ') : p.ArchitecturalStyle,
    listOfficeName: officeName || null,
    listOfficeKey: p.ListOfficeKey || null,
    listAgentName: p.ListAgentFullName || null,
    taxAnnual: p.TaxAnnualAmount || null,
    listedAt: p.OriginalEntryTimestamp || null,
    modifiedAt: p.ModificationTimestamp || null,
    img: null,
    raw: p,
  };
}

// ============================================================
// OData query builders
// ============================================================

// PRIME's actual SWO footprint. TRREB suffixes city names with internal
// district codes ("London North", "London South", "Strathroy-Caradoc",
// "Lambton Shores"), so we match by **prefix**, not equality. Hamlets like
// Grand Bend and Bayfield are inside larger municipalities (Lambton Shores,
// Bluewater) — the prefix list covers them via their parent.
// AMPRE's Elasticsearch parser caps `or` clauses around 26, so this list
// is intentionally capped at 25 and ordered by PRIME priority. Add more by
// trimming lower-priority entries first.
const PRIME_SWO_CITY_PREFIXES = [
  'London',                  // London North / South / East / West
  'Middlesex',               // Middlesex Centre (Ilderton, Komoka)
  'Lucan',                   // Lucan Biddulph
  'North Middlesex',         // Ailsa Craig, Parkhill
  'Strathroy',               // Strathroy-Caradoc (Mt Brydges)
  'Adelaide',                // Adelaide Metcalfe
  'Thames Centre',           // Dorchester, Thorndale
  'Southwest Middlesex',
  'Lambton Shores',          // Grand Bend, Forest, Thedford, Arkona
  'Sarnia',
  'Plympton',                // Plympton-Wyoming
  'St. Thomas',
  'Central Elgin',           // Port Stanley, Belmont
  'Aylmer',
  'Bayham',
  'Malahide',
  'Bluewater',               // Bayfield, Zurich, Hensall
  'Goderich',
  'South Huron',             // Exeter, Crediton, Dashwood
  'Huron East',              // Seaforth, Brussels
  'Central Huron',           // Clinton, Auburn
  'North Huron',
  'Ashfield',                // Ashfield-Colborne-Wawanosh
  'Howick',
  'Morris',                  // Morris-Turnberry
];

function buildListingsFilter({ cityPrefixes, cities, minPrice, maxPrice, beds, type, subType, status = 'Active', txType = 'For Sale' } = {}) {
  const parts = [];
  if (status) parts.push(`StandardStatus eq '${status}'`);
  // Filter out rentals — TRREB AMPRE returns both For Sale + For Lease records
  // under StandardStatus='Active'. Without this, $12/mo rental rows leak into
  // the listings rail, median calculations, and PRIME-listed counts.
  if (txType) parts.push(`TransactionType eq '${txType}'`);
  // NOTE: TRREB AMPRE marks every VOW-feed record as ContractStatus='Unavailable'
  // (the field distinguishes VOW-only from IDX-syndicated), so we don't filter
  // on it — doing so empties the dataset.
  // Exclude TRREB's "Deleted" sentinel rows that leak into Active queries.
  parts.push(`City ne 'Deleted'`);
  // **Zombie filter happens client-side** (see filterLiveListings). TRREB
  // leaves StandardStatus='Active' on Terminated/Expired/Sold records, and
  // adding the 7 MlsStatus `ne` clauses to OData overwhelms AMPRE's
  // Elasticsearch query planner when combined with the 25-prefix OR list
  // (silent server-side timeouts). Cheaper to ask for MlsStatus and
  // ExpirationDate in $select and drop zombies in JS.
  if (cityPrefixes && cityPrefixes.length) {
    const f = cityPrefixes
      .map(c => `startswith(City, '${c.replace(/'/g, "''")}')`)
      .join(' or ');
    parts.push(`(${f})`);
  } else if (cities && cities.length) {
    const f = cities.map(c => `City eq '${c.replace(/'/g, "''")}'`).join(' or ');
    parts.push(`(${f})`);
  }
  if (minPrice) parts.push(`ListPrice ge ${minPrice}`);
  if (maxPrice) parts.push(`ListPrice le ${maxPrice}`);
  if (beds)     parts.push(`BedroomsTotal ge ${beds}`);
  if (type)     parts.push(`PropertyType eq '${type}'`);
  if (subType)  parts.push(`PropertySubType eq '${subType}'`);
  return parts.join(' and ');
}

// ============================================================
// Client-side zombie filter
//
// TRREB AMPRE keeps StandardStatus='Active' on listings that have been
// Terminated, Expired, Suspended, Cancelled, or even Sold — the truthful
// signal lives in MlsStatus, and the contract-end date lives in
// ExpirationDate. Both fields are cheap to $select.
//
// We do this in JS instead of OData because chaining 7 `MlsStatus ne`
// clauses on top of the 25-prefix OR list overwhelms AMPRE's
// Elasticsearch query planner (silent server-side timeouts).
// ============================================================
const ZOMBIE_MLS_STATUSES = new Set([
  'Terminated', 'Expired', 'Suspended', 'Cancelled',
  'Sold', 'Sold Conditional', 'Leased', 'Leased Conditional',
]);

function isLiveListing(p) {
  if (p.MlsStatus && ZOMBIE_MLS_STATUSES.has(p.MlsStatus)) return false;
  if (p.ExpirationDate) {
    const exp = new Date(p.ExpirationDate);
    if (!isNaN(exp) && exp.getTime() < Date.now() - 86400000) return false;
  }
  return true;
}

async function fetchListings(opts = {}) {
  const { top = 24, cities, cityPrefixes, minPrice, maxPrice, beds, type, subType } = opts;
  // Default to PRIME's SWO prefix list unless caller explicitly passes null.
  const prefixList = cityPrefixes === null ? null
    : (cityPrefixes && cityPrefixes.length ? cityPrefixes
       : (cities && cities.length ? null : PRIME_SWO_CITY_PREFIXES));

  // Two passes so PRIME's own listings always surface regardless of date:
  //   1. PRIME-listed across our footprint (optionally city-scoped)
  //   2. Most recent inventory matching the city + filters
  // Then dedupe by ListingKey and concat with PRIME first.
  //
  // City scoping for the PRIME pass:
  //   - On the homepage rail (no specific prefix) we let ALL PRIME listings
  //     surface, so SWO buyers see every PRIME-listed home including the
  //     edge-of-footprint ones (Norwich, Zorra, Chatham-Kent).
  //   - On Atlas community pages (specific prefix like ['London']) we
  //     scope PRIME to that prefix too — otherwise Norwich PRIME listings
  //     leak onto the London community page.
  const cityScopeForPrime = cityPrefixes && cityPrefixes.length === 1
    ? ` and startswith(City, '${cityPrefixes[0].replace(/'/g, "''")}')`
    : '';
  // Zombie filtering happens client-side (see filterLiveListings + comments
  // in buildListingsFilter). Adding MlsStatus `ne` chains here would slow
  // the proxy query enough to time out on cold cache.
  // PRIME's office name appears in TWO different capitalizations in the
  // AMPRE feed — `PRIME REAL ESTATE BROKERAGE` (the active 90+ listings)
  // and `Prime Real Estate Brokerage` (a handful of legacy/terminated rows).
  // OData `contains()` is case-sensitive (no `tolower` in TRREB's parser),
  // so we have to match both explicitly or we miss the entire live book.
  const primeOfficeMatch = `(contains(ListOfficeName, 'PRIME REAL ESTATE') or contains(ListOfficeName, 'Prime Real Estate'))`;
  const primeFilter = `StandardStatus eq 'Active' and TransactionType eq 'For Sale' and ${primeOfficeMatch}${cityScopeForPrime}`;
  const swoFilter   = buildListingsFilter({ cityPrefixes: prefixList, cities, minPrice, maxPrice, beds, type, subType });

  const [primeData, swoData] = await Promise.all([
    ampreFetch('/Property', {
      '$filter':  primeFilter,
      // Over-fetch to absorb client-side zombie filter (isLiveListing drops
      // Terminated/Expired/Sold records that AMPRE still reports as Active).
      '$top':     '100',
      '$orderby': 'OriginalEntryTimestamp desc',
    }).catch(() => ({ value: [] })),
    ampreFetch('/Property', {
      '$filter':  swoFilter,
      '$top':     String(Math.max(top * 2, 60)),
      '$orderby': 'OriginalEntryTimestamp desc',
    }),
  ]);

  const seen = new Set();
  const out = [];
  for (const p of (primeData.value || [])) {
    if (seen.has(p.ListingKey)) continue;
    if (!isLiveListing(p)) continue;
    seen.add(p.ListingKey); out.push(p);
  }
  for (const p of (swoData.value || [])) {
    if (seen.has(p.ListingKey)) continue;
    if (!isLiveListing(p)) continue;
    seen.add(p.ListingKey); out.push(p);
    if (out.length >= top + 50) break; // PRIME pass + caller-requested top, plenty.
  }
  return out.map(mapAmpre);
}

async function fetchListingById(listingKey) {
  const data = await ampreFetch('/Property', {
    '$filter': `ListingKey eq '${listingKey.replace(/'/g, "''")}'`,
    '$top': '1',
  });
  const rec = (data.value || [])[0];
  return rec ? mapAmpre(rec) : null;
}

// Batch photo lookup. AMPRE Media endpoint, filter by ResourceRecordKey IN list.
// Returns map of listingKey → [{ url, alt }, ...].
//
// **AMPRE batching gotcha.** A single OR-of-ResourceRecordKey filter with
// `$orderby=Order asc` returns rows in global Order across the OR set, which
// clusters all photos from a handful of listings (a $top of N gets you all
// 30 photos from the first listing before moving on). So:
//   - Hero (limitPerListing=1): constrain with `Order eq 0` so each listing
//     contributes exactly one row, then the OR + $top batches cleanly.
//   - Gallery (limitPerListing>1): fan out one request per listing in
//     parallel so each gets a clean Order-asc page.
async function fetchPhotos(listingKeys, limitPerListing = 1) {
  if (!listingKeys.length) return {};
  if (limitPerListing === 1) {
    // AMPRE's Elasticsearch parser caps OR clauses around 26 — batching the
    // ResourceRecordKey OR into chunks keeps us under the limit. 20 is a
    // safe ceiling that leaves headroom for the other AND clauses.
    //
    // **Why we don't filter `Order eq 0`.** TRREB's Order field isn't
    // 0-indexed on every listing (we see Order starting at 3, 28, 48,
    // even 12 on commercial / land records). Asking for Order eq 0 silently
    // drops those listings entirely. Instead we order by
    // (ResourceRecordKey, Order asc), pull enough rows to cover the chunk's
    // photos at the Largest size (typical max is ~40), and dedupe to the
    // first-per-key in JS. 20 listings × 50 row ceiling = 1000 rows per
    // chunk worst case, well within AMPRE's response size.
    const CHUNK = 20;
    const ROW_CEILING_PER_LISTING = 60;
    const chunks = [];
    for (let i = 0; i < listingKeys.length; i += CHUNK) {
      chunks.push(listingKeys.slice(i, i + CHUNK));
    }
    const results = await Promise.all(chunks.map(chunk => {
      const keyFilter = chunk
        .map(k => `ResourceRecordKey eq '${k.replace(/'/g, "''")}'`)
        .join(' or ');
      return ampreFetch('/Media', {
        '$filter': `(${keyFilter}) and ResourceName eq 'Property' and MediaCategory eq 'Photo' and ImageSizeDescription eq 'Largest'`,
        '$top': String(chunk.length * ROW_CEILING_PER_LISTING),
        '$orderby': 'ResourceRecordKey,Order asc',
        '$select': 'ResourceRecordKey,MediaURL,Order,ImageSizeDescription,ShortDescription',
      }).then(d => d.value || []).catch(() => []);
    }));
    const out = {};
    for (const arr of results) {
      for (const m of arr) {
        const k = m.ResourceRecordKey;
        if (!out[k]) out[k] = [{ url: m.MediaURL, alt: m.ShortDescription }];
      }
    }
    return out;
  }
  // Gallery path: parallel single-key fetches.
  const results = await Promise.all(listingKeys.map(k =>
    ampreFetch('/Media', {
      '$filter': `ResourceRecordKey eq '${k.replace(/'/g, "''")}' and ResourceName eq 'Property' and MediaCategory eq 'Photo' and ImageSizeDescription eq 'Largest'`,
      '$top':    String(limitPerListing),
      '$orderby': 'Order asc',
      '$select': 'ResourceRecordKey,MediaURL,Order,ImageSizeDescription,ShortDescription',
    }).then(d => [k, (d.value || []).map(m => ({ url: m.MediaURL, alt: m.ShortDescription }))])
      .catch(() => [k, []])
  ));
  return Object.fromEntries(results.filter(([, arr]) => arr.length));
}

async function hydratePhotos(listings) {
  const keys = listings.map(l => l.listingKey).filter(Boolean);
  if (!keys.length) return listings;
  try {
    const map = await fetchPhotos(keys, 1);
    return listings.map(l => ({
      ...l,
      img: (map[l.listingKey] && map[l.listingKey][0]?.url) || l.img,
    }));
  } catch (e) {
    return listings;
  }
}

// ============================================================
// React hook — useAmpreListings(opts)
// Returns: { listings, loading, error, source, fetchedAt }
//   source: 'live' | 'mock' | 'cors-blocked' | 'no-proxy' | 'error' | 'forced-mock'
// ============================================================

function useAmpreListings(opts = {}) {
  const key = JSON.stringify(opts);
  const [state, setState] = React.useState({
    listings: [], loading: true, error: null, source: 'pending', fetchedAt: null,
  });

  React.useEffect(() => {
    let cancelled = false;
    const cfg = ampreConfig();

    // VOW guard: no verified consumer session → don't even fetch. This
    // hook is intended for the gated MLS® Search and member-only Detail
    // panels. Public pages must use `useIdxListings`.
    if (!readVowSessionHeader() && cfg.proxyUrl) {
      setState({ listings: [], loading: false, error: null, source: 'no-session', fetchedAt: null });
      return () => { cancelled = true; };
    }

    if (cfg.mode === 'mock') {
      // Explicit mock mode (operator toggled in Tweaks) — render sample
      // shape so designers can iterate without a live feed. Never used in
      // production. See VOW Agreement 6.3(a): only VOW Datafeed listings
      // may be displayed on a Member's VOW.
      const mocked = AMPRE_MOCK_LISTINGS.map(mapAmpre);
      window.__primeAmpreCache = Object.assign({}, window.__primeAmpreCache || {},
        Object.fromEntries(mocked.map(l => [l.id, l])));
      setState({
        listings: mocked,
        loading: false, error: null, source: 'forced-mock', fetchedAt: Date.now(),
      });
      return () => { cancelled = true; };
    }

    setState(s => ({ ...s, loading: true }));
    fetchListings(opts)
      .then(async (live) => {
        const hydrated = await hydratePhotos(live);
        if (!cancelled) {
          window.__primeAmpreCache = Object.assign({}, window.__primeAmpreCache || {},
            Object.fromEntries(hydrated.map(l => [l.id, l])));
          setState({
            listings: hydrated, loading: false, error: null,
            source: 'live', fetchedAt: Date.now(),
          });
        }
      })
      .catch(err => {
        if (cancelled) return;
        // **Compliance-first failure mode.** VOW Agreement 6.3(a) prohibits
        // displaying any listings other than the VOW Datafeed. On feed
        // failure we surface the error and an empty list — consumers see
        // a clear "feed unavailable" state, not synthetic look-alikes that
        // could be mistaken for real MLS records.
        let source = 'error';
        const msg = String(err && err.message || err);
        if (msg.includes('Failed to fetch') || err.name === 'TypeError') {
          source = cfg.proxyUrl ? 'error' : 'cors-blocked';
        }
        setState({
          listings: [], loading: false, error: msg, source, fetchedAt: Date.now(),
        });
      });

    return () => { cancelled = true; };
  }, [key]);

  return state;
}

// ============================================================
// AMPRE-shaped sample data — RESO Data Dictionary fields, GTA listings.
// Used as fallback so the prototype renders real-shaped data even when
// the browser is CORS-blocked. Replace with live results once a proxy
// is deployed.
// ============================================================

const AMPRE_MOCK_LISTINGS = [
  {
    ListingKey: 'W11234567', ListingId: 'W11234567',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 1599000, OriginalListPrice: 1599000,
    UnparsedAddress: '142 Roncesvalles Ave, Toronto, ON M6R 2L3',
    StreetNumber: '142', StreetName: 'Roncesvalles', StreetSuffix: 'Ave',
    City: 'Toronto', StateOrProvince: 'ON', PostalCode: 'M6R 2L3',
    BedroomsTotal: 4, BathroomsTotalInteger: 3, LivingArea: 2640,
    Latitude: 43.6477, Longitude: -79.4498,
    DaysOnMarket: 3, YearBuilt: 1908, LotSizeDimensions: '25 x 142 ft',
    PropertyType: 'Residential', PropertySubType: 'Semi-Detached',
    ListOfficeName: 'PRIME Real Estate Brokerage', ListAgentFullName: 'Justin Konikow',
    TaxAnnualAmount: 7840,
    OriginalEntryTimestamp: '2026-05-17T09:14:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=1600&q=85',
  },
  {
    ListingKey: 'C11234890', ListingId: 'C11234890',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 2895000, OriginalListPrice: 2895000,
    UnparsedAddress: '88 Davenport Rd #1402, Toronto, ON M5R 3V1',
    StreetNumber: '88', StreetName: 'Davenport', StreetSuffix: 'Rd',
    City: 'Toronto', StateOrProvince: 'ON', PostalCode: 'M5R 3V1',
    BedroomsTotal: 3, BathroomsTotalInteger: 3, LivingArea: 1980,
    Latitude: 43.6739, Longitude: -79.3927,
    DaysOnMarket: 5, YearBuilt: 2018, LotSizeDimensions: null,
    PropertyType: 'Residential', PropertySubType: 'Condo Apartment',
    ListOfficeName: 'Sotheby\'s International Realty Canada', ListAgentFullName: 'Anita Springate-Renaud',
    TaxAnnualAmount: 12640,
    OriginalEntryTimestamp: '2026-05-15T11:22:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1600&q=85',
  },
  {
    ListingKey: 'N11235001', ListingId: 'N11235001',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'Price Change',
    ListPrice: 1789000, OriginalListPrice: 1879000, PreviousListPrice: 1879000,
    UnparsedAddress: '47 Cedar Grove Cres, Richmond Hill, ON L4E 0X8',
    StreetNumber: '47', StreetName: 'Cedar Grove', StreetSuffix: 'Cres',
    City: 'Richmond Hill', StateOrProvince: 'ON', PostalCode: 'L4E 0X8',
    BedroomsTotal: 5, BathroomsTotalInteger: 4, LivingArea: 3420,
    Latitude: 43.9166, Longitude: -79.4476,
    DaysOnMarket: 28, YearBuilt: 2014, LotSizeDimensions: '45 x 110 ft',
    PropertyType: 'Residential', PropertySubType: 'Detached',
    ListOfficeName: 'Royal LePage Your Community Realty', ListAgentFullName: 'Mark Wadden',
    TaxAnnualAmount: 9120,
    OriginalEntryTimestamp: '2026-04-21T08:00:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1600&q=85',
  },
  {
    ListingKey: 'W11235444', ListingId: 'W11235444',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 1245000, OriginalListPrice: 1245000,
    UnparsedAddress: '204 Michigan Ave, London, ON N5Y 1J6',
    StreetNumber: '204', StreetName: 'Michigan', StreetSuffix: 'Ave',
    City: 'London', StateOrProvince: 'ON', PostalCode: 'N5Y 1J6',
    BedroomsTotal: 4, BathroomsTotalInteger: 3, LivingArea: 2840,
    Latitude: 42.985, Longitude: -81.245,
    DaysOnMarket: 3, YearBuilt: 1962, LotSizeDimensions: '60 x 140 ft',
    PropertyType: 'Residential', PropertySubType: 'Detached',
    ListOfficeName: 'PRIME Real Estate Brokerage', ListAgentFullName: 'Justin Konikow',
    TaxAnnualAmount: 6240,
    OriginalEntryTimestamp: '2026-05-17T14:30:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=1600&q=85',
  },
  {
    ListingKey: 'X11235789', ListingId: 'X11235789',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 1895000, OriginalListPrice: 1895000,
    UnparsedAddress: '22 Lakeview Dr, Grand Bend, ON N0M 1T0',
    StreetNumber: '22', StreetName: 'Lakeview', StreetSuffix: 'Dr',
    City: 'Grand Bend', StateOrProvince: 'ON', PostalCode: 'N0M 1T0',
    BedroomsTotal: 5, BathroomsTotalInteger: 4, LivingArea: 3640,
    Latitude: 43.323, Longitude: -81.752,
    DaysOnMarket: 5, YearBuilt: 2008, LotSizeDimensions: '112 ft frontage',
    PropertyType: 'Residential', PropertySubType: 'Detached',
    ListOfficeName: 'PRIME Real Estate Brokerage', ListAgentFullName: 'Julie Varley',
    TaxAnnualAmount: 11240,
    OriginalEntryTimestamp: '2026-05-15T16:00:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1600&q=85',
  },
  {
    ListingKey: 'C11235999', ListingId: 'C11235999',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'Price Change',
    ListPrice: 875000, OriginalListPrice: 925000, PreviousListPrice: 925000,
    UnparsedAddress: '14 Bellevue Sq, Toronto, ON M5T 2N3',
    StreetNumber: '14', StreetName: 'Bellevue', StreetSuffix: 'Sq',
    City: 'Toronto', StateOrProvince: 'ON', PostalCode: 'M5T 2N3',
    BedroomsTotal: 2, BathroomsTotalInteger: 2, LivingArea: 1140,
    Latitude: 43.6541, Longitude: -79.4039,
    DaysOnMarket: 22, YearBuilt: 1895, LotSizeDimensions: '15 x 85 ft',
    PropertyType: 'Residential', PropertySubType: 'Townhouse',
    ListOfficeName: 'Bosley Real Estate Ltd.', ListAgentFullName: 'David Fleming',
    TaxAnnualAmount: 4280,
    OriginalEntryTimestamp: '2026-04-27T10:00:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?w=1600&q=85',
  },
  {
    ListingKey: 'W11236200', ListingId: 'W11236200',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 1395000, OriginalListPrice: 1395000,
    UnparsedAddress: '481 Wortley Rd, London, ON N6C 3R9',
    StreetNumber: '481', StreetName: 'Wortley', StreetSuffix: 'Rd',
    City: 'London', StateOrProvince: 'ON', PostalCode: 'N6C 3R9',
    BedroomsTotal: 4, BathroomsTotalInteger: 4, LivingArea: 2980,
    Latitude: 42.969, Longitude: -81.252,
    DaysOnMarket: 2, YearBuilt: 1924, LotSizeDimensions: '55 x 145 ft',
    PropertyType: 'Residential', PropertySubType: 'Detached',
    ListOfficeName: 'PRIME Real Estate Brokerage', ListAgentFullName: 'Shannon Grogan',
    TaxAnnualAmount: 7920,
    OriginalEntryTimestamp: '2026-05-18T11:00:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?w=1600&q=85',
  },
  {
    ListingKey: 'N11236355', ListingId: 'N11236355',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 2195000, OriginalListPrice: 2195000,
    UnparsedAddress: '215 The Bridle Walk, Markham, ON L6C 0K4',
    StreetNumber: '215', StreetName: 'The Bridle', StreetSuffix: 'Walk',
    City: 'Markham', StateOrProvince: 'ON', PostalCode: 'L6C 0K4',
    BedroomsTotal: 5, BathroomsTotalInteger: 5, LivingArea: 4180,
    Latitude: 43.8918, Longitude: -79.3214,
    DaysOnMarket: 6, YearBuilt: 2010, LotSizeDimensions: '50 x 115 ft',
    PropertyType: 'Residential', PropertySubType: 'Detached',
    ListOfficeName: 'Re/Max Realtron Realty Inc.', ListAgentFullName: 'Patrick Rocca',
    TaxAnnualAmount: 11340,
    OriginalEntryTimestamp: '2026-05-14T09:00:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1600&q=85',
  },
  {
    ListingKey: 'W11236500', ListingId: 'W11236500',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 4490000, OriginalListPrice: 4490000,
    UnparsedAddress: '92 Heath St W, Toronto, ON M4V 1T4',
    StreetNumber: '92', StreetName: 'Heath', StreetSuffix: 'St W',
    City: 'Toronto', StateOrProvince: 'ON', PostalCode: 'M4V 1T4',
    BedroomsTotal: 5, BathroomsTotalInteger: 5, LivingArea: 4720,
    Latitude: 43.6873, Longitude: -79.3964,
    DaysOnMarket: 8, YearBuilt: 1928, LotSizeDimensions: '40 x 130 ft',
    PropertyType: 'Residential', PropertySubType: 'Detached',
    ListOfficeName: 'Chestnut Park Real Estate Limited', ListAgentFullName: 'Cailey Heaps',
    TaxAnnualAmount: 22480,
    OriginalEntryTimestamp: '2026-05-12T13:00:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1600&q=85',
  },
  {
    ListingKey: 'E11236701', ListingId: 'E11236701',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 989000, OriginalListPrice: 989000,
    UnparsedAddress: '38 Logan Ave, Toronto, ON M4M 2M8',
    StreetNumber: '38', StreetName: 'Logan', StreetSuffix: 'Ave',
    City: 'Toronto', StateOrProvince: 'ON', PostalCode: 'M4M 2M8',
    BedroomsTotal: 3, BathroomsTotalInteger: 2, LivingArea: 1480,
    Latitude: 43.6594, Longitude: -79.3434,
    DaysOnMarket: 4, YearBuilt: 1912, LotSizeDimensions: '18 x 88 ft',
    PropertyType: 'Residential', PropertySubType: 'Semi-Detached',
    ListOfficeName: 'Bosley Real Estate Ltd.', ListAgentFullName: 'Sage Sharp-Scott',
    TaxAnnualAmount: 4720,
    OriginalEntryTimestamp: '2026-05-16T08:30:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?w=1600&q=85',
  },
  {
    ListingKey: 'W11236840', ListingId: 'W11236840',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 1125000, OriginalListPrice: 1125000,
    UnparsedAddress: '7 Heritage Ln, Ilderton, ON N0M 2A0',
    StreetNumber: '7', StreetName: 'Heritage', StreetSuffix: 'Ln',
    City: 'Ilderton', StateOrProvince: 'ON', PostalCode: 'N0M 2A0',
    BedroomsTotal: 4, BathroomsTotalInteger: 3, LivingArea: 2410,
    Latitude: 43.054, Longitude: -81.391,
    DaysOnMarket: 28, YearBuilt: 2012, LotSizeDimensions: '70 x 165 ft',
    PropertyType: 'Residential', PropertySubType: 'Detached',
    PreviousListPrice: 1175000,
    ListOfficeName: 'PRIME Real Estate Brokerage', ListAgentFullName: 'Kim Depencier',
    TaxAnnualAmount: 6840,
    OriginalEntryTimestamp: '2026-04-21T14:00:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1600&q=85',
  },
  {
    ListingKey: 'C11237022', ListingId: 'C11237022',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 749000, OriginalListPrice: 749000,
    UnparsedAddress: '510 King St W #802, Toronto, ON M5V 1L7',
    StreetNumber: '510', StreetName: 'King', StreetSuffix: 'St W',
    City: 'Toronto', StateOrProvince: 'ON', PostalCode: 'M5V 1L7',
    BedroomsTotal: 1, BathroomsTotalInteger: 1, LivingArea: 685,
    Latitude: 43.6451, Longitude: -79.4007,
    DaysOnMarket: 11, YearBuilt: 2019, LotSizeDimensions: null,
    PropertyType: 'Residential', PropertySubType: 'Condo Apartment',
    ListOfficeName: 'Re/Max Hallmark Realty Ltd.', ListAgentFullName: 'Andre Kutyan',
    TaxAnnualAmount: 3120,
    OriginalEntryTimestamp: '2026-05-08T10:00:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1600&q=85',
  },
  // ---- Multi-asset variety: one farm, one commercial, one recreational ----
  {
    ListingKey: 'X11240001', ListingId: 'X11240001',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 2495000, OriginalListPrice: 2495000,
    UnparsedAddress: '14219 Sixteen Mile Rd, Lucan Biddulph, ON N0M 2J0',
    StreetNumber: '14219', StreetName: 'Sixteen Mile', StreetSuffix: 'Rd',
    City: 'Lucan Biddulph', StateOrProvince: 'ON', PostalCode: 'N0M 2J0',
    BedroomsTotal: 4, BathroomsTotalInteger: 2, LivingArea: 2280,
    Latitude: 43.184, Longitude: -81.412,
    DaysOnMarket: 9, YearBuilt: 1924, LotSizeDimensions: '142 acres workable',
    LotSizeArea: 142, LotSizeUnits: 'acres',
    PropertyType: 'Farm', PropertySubType: 'Cash Crop',
    ListOfficeName: 'PRIME Real Estate Brokerage', ListAgentFullName: 'Trevor Tyson',
    TaxAnnualAmount: 8420,
    OriginalEntryTimestamp: '2026-05-10T08:00:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1600&q=85',
  },
  {
    ListingKey: 'X11240288', ListingId: 'X11240288',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 3850000, OriginalListPrice: 3850000,
    UnparsedAddress: '624 Richmond St, London, ON N6A 3G3',
    StreetNumber: '624', StreetName: 'Richmond', StreetSuffix: 'St',
    City: 'London', StateOrProvince: 'ON', PostalCode: 'N6A 3G3',
    BedroomsTotal: 0, BathroomsTotalInteger: 4, LivingArea: 12400,
    Latitude: 42.989, Longitude: -81.252,
    DaysOnMarket: 18, YearBuilt: 1962, LotSizeDimensions: '88 x 165 ft',
    PropertyType: 'Commercial', PropertySubType: 'Multi-Use',
    ListOfficeName: 'CBRE Limited', ListAgentFullName: 'Peter Whatmore',
    TaxAnnualAmount: 38420,
    OriginalEntryTimestamp: '2026-05-01T11:00:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1554435493-93422e8d1a41?w=1600&q=85',
  },
  {
    ListingKey: 'X11240522', ListingId: 'X11240522',
    StandardStatus: 'Active', ContractStatus: 'Available', MlsStatus: 'New',
    ListPrice: 1395000, OriginalListPrice: 1395000,
    UnparsedAddress: '47 Highland Glen Rd, Bayfield, ON N0M 1G0',
    StreetNumber: '47', StreetName: 'Highland Glen', StreetSuffix: 'Rd',
    City: 'Bayfield', StateOrProvince: 'ON', PostalCode: 'N0M 1G0',
    BedroomsTotal: 4, BathroomsTotalInteger: 3, LivingArea: 2240,
    Latitude: 43.566, Longitude: -81.701,
    DaysOnMarket: 14, YearBuilt: 1998, LotSizeDimensions: '120 ft frontage',
    PropertyType: 'Residential', PropertySubType: 'Cottage',
    ListOfficeName: 'PRIME Real Estate Brokerage', ListAgentFullName: 'Sam Gerofsky',
    TaxAnnualAmount: 5840,
    OriginalEntryTimestamp: '2026-05-05T09:30:00Z',
    ImageURL: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1600&q=85',
  },
];

// Augment mapAmpre to pick up sample ImageURL when raw is from the mock set
const _mapAmpreOrig = mapAmpre;
mapAmpre = function (p) {
  const m = _mapAmpreOrig(p);
  if (!m.img && p.ImageURL) m.img = p.ImageURL;
  return m;
};

// ============================================================
// IDX-safe field mapping
//
// Per PropTx VOW Best Practices, the IDX feed cannot expose:
//   - Days on Market (or any DOM-derived count)
//   - Original list price (price history)
//   - Previous list price (price-change events)
//   - Close price / close date (sold data)
//   - Any sold / leased / terminated / expired listings
//
// `mapIdx` runs after the IDX query returns and STRIPS these fields
// before the record reaches the React tree. Even if a public page
// reaches into `.raw`, it can't surface VOW-only data, because the
// IDX query selector + this strip both contribute to the same hard
// boundary. Defence in depth.
// ============================================================
function mapIdx(p) {
  // Lean copy of the raw row with VOW-only fields removed entirely. We
  // *replace* the row so `.raw` is safe to inspect downstream.
  const safe = { ...p };
  delete safe.DaysOnMarket;
  delete safe.PreviousListPrice;
  delete safe.OriginalListPrice;
  delete safe.ClosePrice;
  delete safe.CloseDate;
  delete safe.PendingTimestamp;
  delete safe.PurchaseContractDate;
  // Re-use the existing mapper for everything else (address, geo, brokerage
  // attribution, asset class). Then clear the derived VOW-only fields on
  // the mapped record too.
  const mapped = _mapAmpreOrig(safe);
  mapped.dom = null;
  mapped.previousPrice = null;
  mapped.originalPrice = mapped.price; // public sees current ask only
  // PRICE CUT status implies prior listing price — strip the badge.
  if (mapped.status === 'PRICE CUT') {
    mapped.status = (mapped.mlsStatus || 'ACTIVE').toUpperCase();
  }
  if (mapped.standardStatus !== 'Active') {
    // Should never happen given the IDX OData filter, but defensive belt.
    mapped.status = 'ACTIVE';
  }
  if (!mapped.img && safe.ImageURL) mapped.img = safe.ImageURL;
  mapped.raw = safe;
  return mapped;
}

// ============================================================
// IDX query helpers — public, no consumer auth, no VOW fields
// ============================================================

async function fetchIdxListings(opts = {}) {
  const { top = 24, cities, cityPrefixes, minPrice, maxPrice, beds, type, subType } = opts;
  const prefixList = cityPrefixes === null ? null
    : (cityPrefixes && cityPrefixes.length ? cityPrefixes
       : (cities && cities.length ? null : PRIME_SWO_CITY_PREFIXES));

  const cityScopeForPrime = cityPrefixes && cityPrefixes.length === 1
    ? ` and startswith(City, '${cityPrefixes[0].replace(/'/g, "''")}')`
    : '';
  const primeOfficeMatch = `(contains(ListOfficeName, 'PRIME REAL ESTATE') or contains(ListOfficeName, 'Prime Real Estate'))`;
  const primeFilter = `StandardStatus eq 'Active' and TransactionType eq 'For Sale' and ${primeOfficeMatch}${cityScopeForPrime}`;
  const swoFilter   = buildListingsFilter({ cityPrefixes: prefixList, cities, minPrice, maxPrice, beds, type, subType });

  // $select is narrowed to IDX-safe fields. Even if AMPRE's token-scoping
  // were to allow VOW fields through (it shouldn't on the IDX token), the
  // narrow $select means we never receive them.
  // **LivingArea is VOW-only.** TRREB's IDX token returns HTTP 400 on any
  // query that selects `LivingArea` — it's gated behind the VOW feed. The
  // fallback chain in mapIdx() picks up square footage from
  // AboveGradeFinishedArea or BuildingAreaTotal, which the IDX token does
  // allow. Leave LivingArea OUT of this list; it's in the VOW path's $select.
  const IDX_SELECT = [
    'ListingKey','ListingId','MlsStatus','StandardStatus','ContractStatus',
    'ListPrice','UnparsedAddress','StreetNumber','StreetName','StreetSuffix',
    'City','StateOrProvince','PostalCode','BedroomsTotal','BathroomsTotalInteger',
    'AboveGradeFinishedArea','BuildingAreaTotal','Latitude','Longitude',
    'YearBuilt','LotSizeDimensions','LotSizeArea','LotSizeUnits',
    'PropertyType','PropertySubType','ArchitecturalStyle',
    'ListOfficeName','ListOfficeKey','ListAgentFullName',
    'TaxAnnualAmount','ModificationTimestamp',
    'ExpirationDate','TransactionType',
  ].join(',');

  const [primeData, swoData] = await Promise.all([
    idxFetch('/Property', {
      '$filter':  primeFilter,
      '$top':     '100',
      '$orderby': 'ModificationTimestamp desc',
      '$select':  IDX_SELECT,
    }).catch(() => ({ value: [] })),
    idxFetch('/Property', {
      '$filter':  swoFilter,
      '$top':     String(Math.max(top * 2, 60)),
      '$orderby': 'ModificationTimestamp desc',
      '$select':  IDX_SELECT,
    }),
  ]);

  const seen = new Set();
  const out = [];
  for (const p of (primeData.value || [])) {
    if (seen.has(p.ListingKey)) continue;
    if (!isLiveListing(p)) continue;
    seen.add(p.ListingKey); out.push(p);
  }
  for (const p of (swoData.value || [])) {
    if (seen.has(p.ListingKey)) continue;
    if (!isLiveListing(p)) continue;
    seen.add(p.ListingKey); out.push(p);
    if (out.length >= top + 50) break;
  }
  return out.map(mapIdx);
}

async function fetchIdxPhotos(listingKeys, limitPerListing = 1, options = {}) {
  if (!listingKeys.length) return {};
  if (limitPerListing === 1) {
    const CHUNK = 20;
    const ROW_CEILING_PER_LISTING = 60;
    const chunks = [];
    for (let i = 0; i < listingKeys.length; i += CHUNK) {
      chunks.push(listingKeys.slice(i, i + CHUNK));
    }
    const results = await Promise.all(chunks.map(chunk => {
      const keyFilter = chunk
        .map(k => `ResourceRecordKey eq '${k.replace(/'/g, "''")}'`)
        .join(' or ');
      return idxFetch('/Media', {
        '$filter': `(${keyFilter}) and ResourceName eq 'Property' and MediaCategory eq 'Photo' and ImageSizeDescription eq 'Largest'`,
        '$top': String(chunk.length * ROW_CEILING_PER_LISTING),
        '$orderby': 'ResourceRecordKey,Order asc',
        '$select': 'ResourceRecordKey,MediaURL,Order,ImageSizeDescription,ShortDescription',
      }, options).then(d => d.value || []).catch(() => []);
    }));
    const out = {};
    for (const arr of results) {
      for (const m of arr) {
        const k = m.ResourceRecordKey;
        if (!out[k]) out[k] = [{ url: m.MediaURL, alt: m.ShortDescription }];
      }
    }
    return out;
  }
  const results = await Promise.all(listingKeys.map(k =>
    idxFetch('/Media', {
      '$filter': `ResourceRecordKey eq '${k.replace(/'/g, "''")}' and ResourceName eq 'Property' and MediaCategory eq 'Photo' and ImageSizeDescription eq 'Largest'`,
      '$top':    String(limitPerListing),
      '$orderby': 'Order asc',
      '$select': 'ResourceRecordKey,MediaURL,Order,ImageSizeDescription,ShortDescription',
    }, options).then(d => [k, (d.value || []).map(m => ({ url: m.MediaURL, alt: m.ShortDescription }))])
      .catch(() => [k, []])
  ));
  return Object.fromEntries(results.filter(([, arr]) => arr.length));
}

async function hydrateIdxPhotos(listings) {
  const keys = listings.map(l => l.listingKey).filter(Boolean);
  if (!keys.length) return listings;
  try {
    const map = await fetchIdxPhotos(keys, 1);
    return listings.map(l => ({
      ...l,
      img: (map[l.listingKey] && map[l.listingKey][0]?.url) || l.img,
    }));
  } catch (e) {
    return listings;
  }
}

// ============================================================
// Diagnostic helpers
// ============================================================

function ampreSourceLabel(source) {
  return {
    live:          { tone: 'live',     text: 'LIVE · TRREB VOW'          },
    'forced-mock': { tone: 'mock',     text: 'SAMPLE · MOCK MODE'        },
    'cors-blocked':{ tone: 'fallback', text: 'SAMPLE · CORS-BLOCKED, DEPLOY PROXY' },
    'no-proxy':    { tone: 'fallback', text: 'SAMPLE · NO PROXY SET'     },
    'no-session':  { tone: 'fallback', text: 'MLS® SIGN-IN REQUIRED'     },
    error:         { tone: 'fallback', text: 'SAMPLE · FETCH ERROR'      },
    pending:       { tone: 'pending',  text: 'CONNECTING TO TRREB VOW…'  },
    mock:          { tone: 'mock',     text: 'SAMPLE'                    },
  }[source] || { tone: 'mock', text: 'SAMPLE' };
}

// ============================================================
// Server-side proxy sample (Cloudflare Worker).
// Drop this on workers.dev, set the route in Tweaks, you are done.
// ============================================================
const PROXY_SAMPLE = `
// Cloudflare Worker — PRIME AMPRE proxy
// Deploy with \`wrangler deploy\`. Set TOKEN as a secret:
//   wrangler secret put AMPRE_TOKEN
// Then in PRIME, set Tweaks → Proxy URL to your worker URL.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ampre = new URL('https://query.ampre.ca/odata' + url.pathname + url.search);
    const res = await fetch(ampre, {
      headers: { Authorization: 'Bearer ' + env.AMPRE_TOKEN, Accept: 'application/json' },
    });
    const headers = new Headers(res.headers);
    headers.set('Access-Control-Allow-Origin', 'https://primebrokerage.ca');
    headers.set('Cache-Control', 'public, max-age=60');
    return new Response(res.body, { status: res.status, headers });
  },
};
`.trim();

// ============================================================
// Exports
// ============================================================

// ============================================================
// Higher-level hooks for the rest of the site
// ============================================================

// useAmpreFeatured(n) — top-N for homepage rails. Pulls PRIME-listed first,
// then fills with most-recent SWO inventory. Returns same shape as
// useAmpreListings so callers can switch with a one-line change.
function useAmpreFeatured(n = 6) {
  return useAmpreListings({ top: Math.max(n, 12) });
}

// useAmpreByCityPrefix(prefix, n) — Atlas community pages. Single city
// prefix means we stay well under the 25-clause AMPRE cap.
function useAmpreByCityPrefix(prefix, n = 12) {
  const opts = React.useMemo(() => ({ cityPrefixes: [prefix], top: n }), [prefix, n]);
  return useAmpreListings(opts);
}

// useAmpreCityStats(prefix) — { activeCount, medianPrice, avgDom, soldYTD }
// for an Atlas community page. Issues 2 OData queries with $count:
//   1. Active in this city prefix
//   2. Sold-in-last-12mo in this city prefix
// Falls back to whatever sample stats the caller passes in.
function useAmpreCityStats(prefix, fallback = {}) {
  const [state, setState] = React.useState({
    loading: true, source: 'pending', error: null,
    activeCount: fallback.active || 0,
    medianPrice: fallback.median || 0,
    avgDom: fallback.dom || 0,
    soldYTD: fallback.soldYTD || 0,
  });

  React.useEffect(() => {
    let cancelled = false;
    const cfg = ampreConfig();

    // VOW guard: no session → return fallback shape, never fetch.
    // For non-gated stats (activeCount, median) use `useIdxCityStats` on
    // the public side; this VOW hook is for member-only soldYTD + avgDom.
    if (!readVowSessionHeader() && cfg.proxyUrl) {
      setState({
        loading: false, source: 'no-session', error: null,
        activeCount: fallback.active || 0, medianPrice: fallback.median || 0,
        avgDom: fallback.dom || 0, soldYTD: fallback.soldYTD || 0,
      });
      return () => { cancelled = true; };
    }

    if (cfg.mode === 'mock') {
      setState({
        loading: false, source: 'forced-mock', error: null,
        activeCount: fallback.active || 0, medianPrice: fallback.median || 0,
        avgDom: fallback.dom || 0, soldYTD: fallback.soldYTD || 0,
      });
      return () => { cancelled = true; };
    }

    // Pull a reasonable sample to compute median + DOM (AMPRE returns full records,
    // no $apply aggregations in the SaaS plan — we compute client-side from a
    // 200-row sample which is plenty for stable median + mean DOM).
    // Sale-only filter prevents rental listings from polluting the median.
    const cityFilter = `startswith(City, '${prefix.replace(/'/g, "''")}')`;
    Promise.all([
      ampreFetch('/Property', {
        '$filter': `StandardStatus eq 'Active' and TransactionType eq 'For Sale' and ${cityFilter}`,
        '$top': '200',
        '$select': 'ListPrice,DaysOnMarket,OriginalEntryTimestamp,City,MlsStatus,ExpirationDate',
        '$count': 'true',
      }),
      ampreFetch('/Property', {
        '$filter': `StandardStatus eq 'Closed' and TransactionType eq 'For Sale' and ${cityFilter} and CloseDate ge ${new Date(Date.now() - 365 * 86400000).toISOString().slice(0,10)}`,
        '$top': '1',
        '$count': 'true',
      }).catch(() => ({ '@odata.count': 0 })),
    ]).then(([active, sold]) => {
      if (cancelled) return;
      // Drop zombies (Terminated/Expired/Sold-but-still-Active) before computing
      // median + DOM so the community page stats reflect real live inventory.
      const liveRows = (active.value || []).filter(isLiveListing);
      const prices  = liveRows.map(p => p.ListPrice || 0).filter(p => p > 1000).sort((a, b) => a - b);
      // DaysOnMarket is often null in the feed (VOW-gated field). Fall back to
      // days-since-OriginalEntryTimestamp so the avg stays meaningful.
      const nowMs = Date.now();
      const doms = liveRows.map(p => {
        if (p.DaysOnMarket != null && p.DaysOnMarket >= 0) return p.DaysOnMarket;
        if (p.OriginalEntryTimestamp) {
          const days = Math.round((nowMs - new Date(p.OriginalEntryTimestamp).getTime()) / 86400000);
          return days >= 0 && days < 365 ? days : null;
        }
        return null;
      }).filter(d => d != null);
      const median  = prices.length ? prices[Math.floor(prices.length / 2)] : 0;
      const avgDom  = doms.length ? Math.round(doms.reduce((a, b) => a + b, 0) / doms.length) : 0;
      // Scale @odata.count down by the zombie ratio in our sample (best
      // estimate without a separate count query).
      const ratio = (active.value || []).length
        ? liveRows.length / (active.value || []).length
        : 1;
      const rawCount = active['@odata.count'] || (active.value || []).length;
      setState({
        loading: false, source: 'live', error: null,
        activeCount: Math.round(rawCount * ratio),
        medianPrice: median, avgDom,
        soldYTD: sold['@odata.count'] || 0,
      });
    }).catch(err => {
      if (cancelled) return;
      setState({
        loading: false, source: 'error', error: err.message,
        activeCount: fallback.active || 0, medianPrice: fallback.median || 0,
        avgDom: fallback.dom || 0, soldYTD: fallback.soldYTD || 0,
      });
    });
    return () => { cancelled = true; };
  }, [prefix]);

  return state;
}

// useAmprePhotos(listingKey, limit) — full photo gallery for a listing.
// AMPRE returns up to 40 photos per listing (post-2021). We request up to
// `limit` (default 24, enough for a hero + grid + lightbox) and surface
// them in Order-asc, the order the listing agent uploaded them.
//
// Returns { photos: [{url, alt}], loading, source }.
function useAmprePhotos(listingKey, limit = 24) {
  const [state, setState] = React.useState({ photos: [], loading: true, source: 'pending' });
  React.useEffect(() => {
    let cancelled = false;
    if (!listingKey) {
      setState({ photos: [], loading: false, source: 'no-listing' });
      return () => { cancelled = true; };
    }
    const cfg = ampreConfig();

    // VOW gallery is now legacy. Public detail pages use `useIdxPhotos`.
    // If no session, short-circuit so we never invoke the VOW token for
    // a photo lookup that the IDX feed could have served.
    if (!readVowSessionHeader() && cfg.proxyUrl) {
      setState({ photos: [], loading: false, source: 'no-session' });
      return () => { cancelled = true; };
    }

    if (cfg.mode === 'mock') {
      setState({ photos: [], loading: false, source: 'forced-mock' });
      return () => { cancelled = true; };
    }
    fetchPhotos([listingKey], limit).then(map => {
      if (cancelled) return;
      const arr = map[listingKey] || [];
      setState({ photos: arr, loading: false, source: arr.length ? 'live' : 'empty' });
    }).catch(err => {
      if (cancelled) return;
      setState({ photos: [], loading: false, source: 'error', error: err.message });
    });
    return () => { cancelled = true; };
  }, [listingKey, limit]);
  return state;
}

// useAmpreSoldNear({listing, limit}) — recent solds matching the listing's
// city + property type + bed range. Used as Detail page "comparables" rail.
function useAmpreSoldNear({ listing, limit = 12 }) {
  const [state, setState] = React.useState({ comparables: [], loading: true, source: 'pending', error: null });

  React.useEffect(() => {
    let cancelled = false;
    if (!listing || !listing.cityRaw) {
      setState({ comparables: [], loading: false, source: 'no-listing', error: null });
      return () => { cancelled = true; };
    }
    const cfg = ampreConfig();

    // VOW guard: sold comparables are member-only data. No session, no fetch.
    if (!readVowSessionHeader() && cfg.proxyUrl) {
      setState({ comparables: [], loading: false, source: 'no-session', error: null });
      return () => { cancelled = true; };
    }

    if (cfg.mode === 'mock') {
      setState({ comparables: [], loading: false, source: 'forced-mock', error: null });
      return () => { cancelled = true; };
    }

    // Build comp filter. Same city, similar bed count (±1), sold in last 12 months.
    const beds = listing.beds || 0;
    const filter = [
      `StandardStatus eq 'Closed'`,
      `TransactionType eq 'For Sale'`,
      `City eq '${(listing.cityRaw || '').replace(/'/g, "''")}'`,
      beds ? `(BedroomsTotal ge ${Math.max(1, beds - 1)} and BedroomsTotal le ${beds + 1})` : null,
      listing.raw?.PropertyType ? `PropertyType eq '${listing.raw.PropertyType.replace(/'/g, "''")}'` : null,
    ].filter(Boolean).join(' and ');

    ampreFetch('/Property', {
      '$filter':  filter,
      '$top':     String(limit),
      '$orderby': 'CloseDate desc',
      '$select':  'ListingKey,UnparsedAddress,ClosePrice,ListPrice,DaysOnMarket,BedroomsTotal,BathroomsTotalInteger,LivingArea,CloseDate',
    }).then(d => {
      if (cancelled) return;
      const comps = (d.value || []).map(p => ({
        addr: (p.UnparsedAddress || '').split(',')[0],
        sold: p.ClosePrice || p.ListPrice,
        list: p.ListPrice,
        dom: p.DaysOnMarket || 0,
        beds: p.BedroomsTotal ?? null,
        baths: p.BathroomsTotalInteger ?? null,
        sqft: p.LivingArea || 0,
        sold_date: p.CloseDate
          ? new Date(p.CloseDate).toLocaleDateString('en-CA', { month: 'short', year: 'numeric' })
          : '—',
        s2l: p.ListPrice ? Math.round(((p.ClosePrice || p.ListPrice) / p.ListPrice) * 1000) / 10 : 100,
      }));
      setState({ comparables: comps, loading: false, source: 'live', error: null });
    }).catch(err => {
      if (cancelled) return;
      setState({ comparables: [], loading: false, source: 'error', error: err.message });
    });
    return () => { cancelled = true; };
  }, [listing?.id]);

  return state;
}

// Diagnostic: clear localStorage cache and force refetch (used by Tweaks panel).
window.useAmpreFeatured = useAmpreFeatured;
window.useAmpreByCityPrefix = useAmpreByCityPrefix;
window.useAmpreCityStats = useAmpreCityStats;
window.useAmpreSoldNear = useAmpreSoldNear;
window.useAmprePhotos = useAmprePhotos;
window.setAmpreConfig = setAmpreConfig;
window.ampreFetch = ampreFetch;
window.mapAmpre = mapAmpre;
window.fetchListings = fetchListings;
window.fetchListingById = fetchListingById;
window.fetchPhotos = fetchPhotos;
window.hydratePhotos = hydratePhotos;
window.useAmpreListings = useAmpreListings;
window.ampreSourceLabel = ampreSourceLabel;
window.AMPRE_MOCK_LISTINGS = AMPRE_MOCK_LISTINGS;
window.AMPRE_PROXY_SAMPLE = PROXY_SAMPLE;
window.PRIME_SWO_CITY_PREFIXES = PRIME_SWO_CITY_PREFIXES;

// ============================================================
// IDX React hooks (PUBLIC — no consumer session required)
//
// Use these on Home, Listings, Atlas, Detail public chrome. They
// return the IDX-safe shape:
//
//   { listings, loading, error, source, fetchedAt }
//   listing.dom is null
//   listing.previousPrice is null
//   listing.originalPrice === listing.price
//
// For sold counts, DOM averages, price-history charts, sold comps:
// use the `useAmpre*` (VOW) hooks instead. Those will throw if the
// consumer hasn't completed the registration + email-verify flow.
// ============================================================

function useIdxListings(opts = {}) {
  const key = JSON.stringify(opts);
  const [state, setState] = React.useState({
    listings: [], loading: true, error: null, source: 'pending', fetchedAt: null,
  });
  React.useEffect(() => {
    let cancelled = false;
    const cfg = ampreConfig();
    if (cfg.mode === 'mock') {
      // Same mock dataset but routed through mapIdx so VOW fields stay
      // stripped, matching the live IDX wire shape.
      const mocked = AMPRE_MOCK_LISTINGS.map(mapIdx);
      window.__primeIdxCache = Object.assign({}, window.__primeIdxCache || {},
        Object.fromEntries(mocked.map(l => [l.id, l])));
      setState({ listings: mocked, loading: false, error: null, source: 'forced-mock', fetchedAt: Date.now() });
      return () => { cancelled = true; };
    }
    setState(s => ({ ...s, loading: true }));
    fetchIdxListings(opts)
      .then(async (live) => {
        const hydrated = await hydrateIdxPhotos(live);
        if (cancelled) return;
        window.__primeIdxCache = Object.assign({}, window.__primeIdxCache || {},
          Object.fromEntries(hydrated.map(l => [l.id, l])));
        // Also write into the shared cache so DetailPage's resolution
        // order still finds the listing if a public visitor clicks
        // through from Listings to Detail.
        window.__primeAmpreCache = Object.assign({}, window.__primeAmpreCache || {},
          Object.fromEntries(hydrated.map(l => [l.id, l])));
        setState({ listings: hydrated, loading: false, error: null, source: 'live', fetchedAt: Date.now() });
      })
      .catch(err => {
        if (cancelled) return;
        const msg = String(err && err.message || err);
        let source = 'error';
        if (msg.includes('Failed to fetch') || err.name === 'TypeError') {
          source = cfg.proxyUrl ? 'error' : 'cors-blocked';
        }
        setState({ listings: [], loading: false, error: msg, source, fetchedAt: Date.now() });
      });
    return () => { cancelled = true; };
  }, [key]);
  return state;
}

function useIdxFeatured(n = 6) {
  return useIdxListings({ top: Math.max(n, 12) });
}

function useIdxByCityPrefix(prefix, n = 12) {
  const opts = React.useMemo(() => ({ cityPrefixes: [prefix], top: n }), [prefix, n]);
  return useIdxListings(opts);
}

// IDX city stats — Active count + median list price ONLY.
// soldYTD and avgDom are VOW-only and intentionally absent here;
// any consumer who needs them must sign in (use `useAmpreCityStats`).
function useIdxCityStats(prefix, fallback = {}) {
  const [state, setState] = React.useState({
    loading: true, source: 'pending', error: null,
    activeCount: fallback.active || 0,
    medianPrice: fallback.median || 0,
  });
  React.useEffect(() => {
    let cancelled = false;
    const cfg = ampreConfig();
    if (cfg.mode === 'mock') {
      setState({
        loading: false, source: 'forced-mock', error: null,
        activeCount: fallback.active || 0, medianPrice: fallback.median || 0,
      });
      return () => { cancelled = true; };
    }
    const cityFilter = `startswith(City, '${prefix.replace(/'/g, "''")}')`;
    idxFetch('/Property', {
      '$filter': `StandardStatus eq 'Active' and TransactionType eq 'For Sale' and ${cityFilter}`,
      '$top': '200',
      '$select': 'ListPrice,City,MlsStatus,ExpirationDate',
      '$count': 'true',
    }).then(active => {
      if (cancelled) return;
      const liveRows = (active.value || []).filter(isLiveListing);
      const prices = liveRows.map(p => p.ListPrice || 0).filter(p => p > 1000).sort((a, b) => a - b);
      const median = prices.length ? prices[Math.floor(prices.length / 2)] : 0;
      const ratio = (active.value || []).length
        ? liveRows.length / (active.value || []).length
        : 1;
      const rawCount = active['@odata.count'] || (active.value || []).length;
      setState({
        loading: false, source: 'live', error: null,
        activeCount: Math.round(rawCount * ratio),
        medianPrice: median,
      });
    }).catch(err => {
      if (cancelled) return;
      setState({
        loading: false, source: 'error', error: err.message,
        activeCount: fallback.active || 0, medianPrice: fallback.median || 0,
      });
    });
    return () => { cancelled = true; };
  }, [prefix]);
  return state;
}

// IDX photo gallery. Same wire shape as useAmprePhotos but uses the
// public proxy path. Safe for public detail pages.
function useIdxPhotos(listingKey, limit = 24) {
  const [state, setState] = React.useState({ photos: [], loading: true, source: 'pending' });
  React.useEffect(() => {
    let cancelled = false;
    if (!listingKey) {
      setState({ photos: [], loading: false, source: 'no-listing' });
      return () => { cancelled = true; };
    }
    const cfg = ampreConfig();
    if (cfg.mode === 'mock') {
      setState({ photos: [], loading: false, source: 'forced-mock' });
      return () => { cancelled = true; };
    }
    fetchIdxPhotos([listingKey], limit).then(map => {
      if (cancelled) return;
      const arr = map[listingKey] || [];
      setState({ photos: arr, loading: false, source: arr.length ? 'live' : 'empty' });
    }).catch(err => {
      if (cancelled) return;
      setState({ photos: [], loading: false, source: 'error', error: err.message });
    });
    return () => { cancelled = true; };
  }, [listingKey, limit]);
  return state;
}

// IDX source-label — same chip language as the VOW path but labels
// the data source as IDX, so the operator can see which feed each
// page is talking to.
function idxSourceLabel(source) {
  return {
    live:          { tone: 'live',     text: 'LIVE · TRREB IDX'          },
    'forced-mock': { tone: 'mock',     text: 'SAMPLE · MOCK MODE'        },
    'cors-blocked':{ tone: 'fallback', text: 'SAMPLE · CORS-BLOCKED, DEPLOY PROXY' },
    'no-proxy':    { tone: 'fallback', text: 'SAMPLE · NO PROXY SET'     },
    error:         { tone: 'fallback', text: 'SAMPLE · FETCH ERROR'      },
    pending:       { tone: 'pending',  text: 'CONNECTING TO TRREB IDX…'  },
    mock:          { tone: 'mock',     text: 'SAMPLE'                    },
  }[source] || { tone: 'mock', text: 'SAMPLE' };
}

window.idxFetch = idxFetch;
window.vowFetch = vowFetch;
window.fetchIdxListings = fetchIdxListings;
window.fetchIdxPhotos = fetchIdxPhotos;
window.hydrateIdxPhotos = hydrateIdxPhotos;
window.mapIdx = mapIdx;
window.useIdxListings = useIdxListings;
window.useIdxFeatured = useIdxFeatured;
window.useIdxByCityPrefix = useIdxByCityPrefix;
window.useIdxCityStats = useIdxCityStats;
window.useIdxPhotos = useIdxPhotos;
window.idxSourceLabel = idxSourceLabel;
