import { normalizeSearchPage, MAX_SEARCH_RESULTS, SEARCH_PAGE_SIZE } from "./search-params.mjs";
import { COUNTY_SCOPES } from "./geography.mjs";
import { isExpiredRecord, publicStreet } from "./public-display.mjs";
import { normalizeListingSearch } from "./listing-search.mjs";
export const PROXY = "https://prime-trreb-proxy.dark-tree-a5b4.workers.dev";
export const SELECT = [
  "ListingKey",
  "ListingId",
  "InternetEntireListingDisplayYN",
  "InternetAddressDisplayYN",
  "PublicRemarks",
  "MlsStatus",
  "StandardStatus",
  "ListPrice",
  "UnparsedAddress",
  "StreetNumber",
  "StreetName",
  "StreetSuffix",
  "City",
  "StateOrProvince",
  "PostalCode",
  "BedroomsTotal",
  "BathroomsTotalInteger",
  "AboveGradeFinishedArea",
  "BuildingAreaTotal",
  "Latitude",
  "Longitude",
  "YearBuilt",
  "LotSizeDimensions",
  "LotSizeArea",
  "LotSizeUnits",
  "PropertyType",
  "PropertySubType",
  "ArchitecturalStyle",
  "ListOfficeName",
  "ListOfficeKey",
  "ListAgentFullName",
  "TaxAnnualAmount",
  "ModificationTimestamp",
  "ExpirationDate",
  "TransactionType",
].join(",");
export const cities = [
  "London",
  "Middlesex",
  "Lucan",
  "North Middlesex",
  "Strathroy",
  "Adelaide",
  "Thames Centre",
  "Southwest Middlesex",
  "Lambton Shores",
  "Sarnia",
  "Plympton",
  "St. Thomas",
  "Central Elgin",
  "Aylmer",
  "Bayham",
  "Malahide",
  "Bluewater",
  "Goderich",
  "South Huron",
  "Huron East",
  "Central Huron",
  "North Huron",
  "Ashfield",
  "Howick",
  "Morris",
  "Kincardine",
  "Dutton",
  "West Elgin",
  "Southwold",
  "Chatham-Kent",
  "Woodstock",
  "Tillsonburg",
  "Norwich",
  "Ingersoll",
  "Zorra",
  "South-West Oxford",
  "Blandford-Blenheim",
  "East Zorra-Tavistock",
  "Norfolk",
  "North Perth",
  "West Perth",
  "Perth East",
  "Perth South",
];
export const satellites = {
  "Grand Bend": "Lambton Shores",
  Bayfield: "Bluewater",
  Exeter: "South Huron",
  Ilderton: "Middlesex Centre",
  "Ailsa Craig": "North Middlesex",
  "Port Stanley": "Central Elgin",
  Komoka: "Middlesex Centre",
  Forest: "Lambton Shores",
};
const quote = (value) => String(value).replace(/'/g, "''");
const sortOrders = { updated: 'ModificationTimestamp desc,ListingKey asc', 'price-asc': 'ListPrice asc,ListingKey asc', 'price-desc': 'ListPrice desc,ListingKey asc' };
function compareListings(a, b, sort) {
  if (sort === 'price-asc' || sort === 'price-desc') {
    // Match OData null ordering; never turn an unknown price into a displayed zero.
    const left = a.ListPrice == null ? -Infinity : Number(a.ListPrice);
    const right = b.ListPrice == null ? -Infinity : Number(b.ListPrice);
    if (left !== right) return (left < right ? -1 : 1) * (sort === 'price-desc' ? -1 : 1);
  } else {
    const changed = (b.ModificationTimestamp || '').localeCompare(a.ModificationTimestamp || '');
    if (changed) return changed;
  }
  return a.ListingKey < b.ListingKey ? -1 : a.ListingKey > b.ListingKey ? 1 : 0;
}
export function searchQuery(input = {}) {
  const p =
    input instanceof URLSearchParams ? Object.fromEntries(input) : input;
  const page = normalizeSearchPage(p.page);
  const parts = [
    "StandardStatus eq 'Active'",
    "InternetEntireListingDisplayYN eq true",
    "InternetAddressDisplayYN eq true",
    "City ne 'Deleted'",
    `TransactionType eq '${p.transaction === "lease" ? "For Lease" : "For Sale"}'`,
  ];
  const city =
    satellites[p.city] || (p.city && p.city !== "All" ? p.city : null);
  const rawTerm = (p.q || "").trim().slice(0, 160);
  const term = rawTerm ? normalizeListingSearch(rawTerm).query : "";
  const termCity = satellites[term] || satellites[rawTerm];
  const county = COUNTY_SCOPES[city] || (!city && COUNTY_SCOPES[term]);
  if (county)
    parts.push("(" + county.map(c => `startswith(City, '${quote(c)}')`).join(" or ") + ")");
  else if (city || termCity)
    parts.push(`startswith(City, '${quote(city || termCity)}')`);
  else if (!term)
    parts.push(
      "(" +
        (p._cities || cities.slice(0, 18))
          .map((c) => `startswith(City, '${c}')`)
          .join(" or ") +
        ")",
    );
  if (term && !termCity && !(county && !city))
    parts.push(
      "(" +
        ["UnparsedAddress", "City", "ListingKey", "PostalCode"]
          .map((f) => `contains(${f}, '${quote(term)}')`)
          .join(" or ") +
        ")",
    );
  for (const [key, field, operator] of [
    ["minPrice", "ListPrice", "ge"],
    ["maxPrice", "ListPrice", "le"],
    ["beds", "BedroomsTotal", "ge"],
    ["baths", "BathroomsTotalInteger", "ge"],
  ]) {
    if (p[key] && p[key] !== "Any") {
      const n = Number(String(p[key]).replace(/[$,\s]/g, ""));
      if (!Number.isFinite(n) || n < 0)
        throw new Error("Enter valid price, bedroom and bathroom filters.");
      parts.push(`${field} ${operator} ${n}`);
    }
  }
  if (p.minPrice && p.maxPrice && Number(String(p.minPrice).replace(/[$,\s]/g, "")) > Number(String(p.maxPrice).replace(/[$,\s]/g, "")))
    throw new Error("Minimum price must be less than maximum price.");
  const type = {
    residential: "Residential",
    commercial: "Commercial",
    farm: "Farm",
    recreational: "Recreational",
  }[p.asset];
  if (type)
    parts.push(
      type === "Farm"
        ? "(contains(PropertySubType, 'Farm') or contains(PropertySubType, 'Vacant') or contains(PropertySubType, 'Land') or PropertyType eq 'Farm')"
        : type === "Recreational"
          ? "(contains(PropertySubType, 'Cottage') or contains(PropertySubType, 'Recreational') or PropertyType eq 'Recreational')"
          : `startswith(PropertyType, '${type}')`,
    );
  if (p.primeOnly === true || p.primeOnly === "true")
    parts.push(
      "(contains(ListOfficeName, 'PRIME REAL ESTATE') or contains(ListOfficeName, 'Prime Real Estate'))",
    );
  return new URLSearchParams({
    $filter: parts.join(" and "),
    $select: SELECT,
    $top: String(Math.min(SEARCH_PAGE_SIZE, MAX_SEARCH_RESULTS - (page - 1) * SEARCH_PAGE_SIZE)),
    $skip: String((page - 1) * SEARCH_PAGE_SIZE),
    $orderby: Object.hasOwn(sortOrders, p.sort) ? sortOrders[p.sort] : sortOrders.updated,
    $count: "true",
  });
}
export function activeRows(rows, now = Date.now()) {
  return rows.filter(
    (p) =>
      p.StandardStatus === "Active" &&
      !isExpiredRecord(p) &&
      p.InternetEntireListingDisplayYN === true &&
      p.InternetAddressDisplayYN === true &&
      p.City !== "Deleted" &&
      !/sold|terminated|expired|suspended|deleted|leased/i.test(
        p.MlsStatus || "",
      ) &&
      (!p.ExpirationDate || Date.parse(p.ExpirationDate) >= now),
  ).map(p => {
    const address = publicStreet(p);
    if (address == null && (p.UnparsedAddress == null || p.UnparsedAddress === '')) return p;
    if (address === p.UnparsedAddress) return p;
    return { ...p, UnparsedAddress: address };
  });
}
async function listingPayload(response) {
  let data;
  try { data = await response.json(); }
  catch {
    // JSON parser errors can contain fragments of the provider response.
    // Public callers receive only a safe, actionable message.
    throw new Error("Listings provider returned invalid data. Please try again.");
  }
  if (!data || !Array.isArray(data.value) || data.value.some(p =>
    !p || typeof p !== "object" || typeof p.ListingKey !== "string" || !p.ListingKey.trim()))
    throw new Error("Listings provider returned invalid data. Please try again.");
  return data;
}
const validCount = data => Number.isSafeInteger(data["@odata.count"]) && data["@odata.count"] >= 0;
export async function getListings(params, fetcher = fetch) {
  const page = normalizeSearchPage(params.page);
  const broad =
    (!params.city || params.city === "All") && !(params.q || "").trim();
  const scopes = broad ? Array.from({ length: Math.ceil(cities.length / 18) }, (_, i) => cities.slice(i * 18, (i + 1) * 18)) : [null];
  const results = await Promise.all(
    scopes.map(async (scope) => {
      const query = searchQuery({ ...params, _cities: scope });
      if (broad) {
        query.set("$top", String(Math.min(page * SEARCH_PAGE_SIZE, MAX_SEARCH_RESULTS)));
        query.set("$skip", "0");
      }
      const requested = Number(query.get("$top"));
      const offset = Number(query.get("$skip") || 0);
      const signal = AbortSignal.timeout(25000);
      const rows = [], seen = new Set();
      let firstCount, firstCountKnown = false;
      const incomplete = () => new Error("The listing feed returned an incomplete page. Please retry or narrow your location and filters.");
      // Fill only the requested display window through the same trusted proxy.
      // Never follow a provider URL or fetch beyond the existing 100-result cap.
      for (let attempt = 0; attempt < 8; attempt++) {
        const next = new URLSearchParams(query);
        next.set("$skip", String(offset + rows.length));
        next.set("$top", String(requested - rows.length));
        const response = await fetcher(
          `${PROXY}/idx/Property?${next.toString().replace(/\+/g, "%20")}`,
          { signal },
        );
        if (!response.ok) throw new Error(`Listings provider returned ${response.status}. Please try again.`);
        const data = await listingPayload(response);
        if (!attempt) { firstCountKnown = validCount(data); firstCount = data["@odata.count"]; }
        else if (validCount(data) !== firstCountKnown || (firstCountKnown && data["@odata.count"] !== firstCount)) throw incomplete();
        if (data.value.length > requested - rows.length) throw incomplete();
        for (const row of data.value) {
          if (seen.has(row.ListingKey)) throw incomplete();
          seen.add(row.ListingKey); rows.push(row);
        }
        const expected = firstCountKnown ? Math.min(requested, Math.max(0, firstCount - offset)) : requested;
        if (rows.length > expected) throw incomplete();
        if (rows.length === expected || (!firstCountKnown && !data["@odata.nextLink"]))
          return {value:rows, ...(firstCountKnown ? {"@odata.count":firstCount} : {})};
        if (!data.value.length) throw incomplete();
      }
      throw incomplete();
    }),
  );
  let rows = results.flatMap((d) => d.value || []);
  if (broad)
    rows = [...new Map(rows.map((p) => [p.ListingKey, p])).values()]
      .sort((a, b) => compareListings(a, b, params.sort))
      .slice((page - 1) * SEARCH_PAGE_SIZE, Math.min(page * SEARCH_PAGE_SIZE, MAX_SEARCH_RESULTS));
  const count = results.every(validCount)
    ? results.reduce((sum, d) => sum + d["@odata.count"], 0)
    : null;
  return {
    value: activeRows(rows).slice(0, Math.min(SEARCH_PAGE_SIZE, MAX_SEARCH_RESULTS - (page - 1) * SEARCH_PAGE_SIZE)),
    count,
    page,
    municipality: satellites[params.city] || satellites[params.q] || null,
  };
}
export async function getListing(id, fetcher = fetch) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return null;
  const query = new URLSearchParams({
    $filter: `ListingKey eq '${id}' and InternetEntireListingDisplayYN eq true and InternetAddressDisplayYN eq true`,
    $select: SELECT,
    $top: "1",
  });
  const response = await fetcher(
    `${PROXY}/idx/Property?${query.toString().replace(/\+/g, "%20")}`,
    { signal: AbortSignal.timeout(25000) },
  );
  if (!response.ok)
    throw new Error("Property details are temporarily unavailable.");
  const data = await listingPayload(response);
  // A provider filter is not proof of record identity. Never render a different
  // property under the requested listing's URL if the provider ignores it.
  return activeRows(data.value).find(listing => listing.ListingKey === id) || null;
}
