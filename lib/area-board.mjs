import { HURON_FARM_CITIES } from './area-stats.mjs';
import { fetchListingPhotos, searchActiveClass, searchActiveResidential } from './active-listings.mjs';
import { RESIDENTIAL_AREA_SEARCHES } from './area-feeds.mjs';
import { fillMissingCoordinates } from './board-layer.mjs';

const BOARD_CAP = 24;
const PHOTO_CAP = 12;

function filtersOf(query) {
  const filters = {};
  for (const key of ['minPrice', 'maxPrice', 'beds']) {
    const value = String(query[key] || '').replace(/[$,\s]/g, '').trim();
    if (/^\d{1,12}$/.test(value)) filters[key] = value;
  }
  return filters;
}

function boardType(value) {
  if (value === 'commercial' || value === 'land' || value === 'waterfront') return value;
  return 'residential';
}

function preset(area, type) {
  if (type === 'commercial' && area === 'london-commercial') {
    return { kind: 'commercial', input: { cities: ['London'], cityPrefix: true, transactions: ['sale', 'lease', 'sale-or-lease'] } };
  }
  if (type === 'land' && area === 'huron-farms') return { kind: 'farm', input: { cities: HURON_FARM_CITIES } };
  if (type === 'land' && area === 'south-huron-farms') return { kind: 'farm', input: { cities: ['South Huron'] } };
  if ((type === 'residential' || type === 'waterfront') && RESIDENTIAL_AREA_SEARCHES[area]) return { kind: 'residential', searches: RESIDENTIAL_AREA_SEARCHES[area] };
  return null;
}

function propertyLabel(row) {
  return String(row && (row.propertyType || row.PropertyType) || '');
}

export function cardsForPage(type, listings) {
  const wanted = type === 'commercial' ? 'commercial' : type === 'land' ? 'land' : 'residential';
  const kept = [];
  for (const row of Array.isArray(listings) ? listings : []) {
    if (!row || typeof row !== 'object') continue;
    const label = propertyLabel(row);
    const sub = String(row.propertySubType || row.PropertySubType || '');
    if (wanted === 'commercial') {
      if (label === 'Commercial' || label.startsWith('Commercial') || sub.startsWith('Commercial')) kept.push(row);
      continue;
    }
    if (wanted === 'land') {
      if (/farm|land|agricultural/i.test(label) || /farm|land|agricultural/i.test(sub)) kept.push(row);
      continue;
    }
    if (!label || label === 'Residential' || label.startsWith('Residential')) kept.push(row);
  }
  return kept;
}

function matches(listing, filters) {
  if (filters.minPrice && (listing.listPrice == null || listing.listPrice < Number(filters.minPrice))) return false;
  if (filters.maxPrice && (listing.listPrice == null || listing.listPrice > Number(filters.maxPrice))) return false;
  if (filters.beds && (listing.beds == null || listing.beds < Number(filters.beds))) return false;
  return true;
}

function publicCard(listing) {
  const address = listing.address || null;
  const lat = address && listing.lat != null && listing.lng != null ? listing.lat : null;
  const lng = address && listing.lat != null && listing.lng != null ? listing.lng : null;
  return {
    id: String(listing.id || ''),
    listingId: typeof listing.listingId === 'string' ? listing.listingId : '',
    address,
    city: listing.city || null,
    listPrice: listing.listPrice ?? null,
    beds: listing.beds ?? null,
    baths: listing.baths ?? null,
    propertyType: listing.propertyType || null,
    propertySubType: listing.propertySubType || '',
    transactionType: listing.transactionType || '',
    listOfficeName: listing.listOfficeName || '',
    status: listing.status || 'Active',
    daysOnMarket: listing.daysOnMarket ?? null,
    buildingAreaTotal: listing.buildingAreaTotal ?? null,
    livingAreaRange: listing.livingAreaRange || '',
    garageSpaces: listing.garageSpaces ?? null,
    parkingTotal: listing.parkingTotal ?? null,
    basement: listing.basement || '',
    openHouse: Boolean(listing.openHouse),
    openHouses: Array.isArray(listing.openHouses) ? listing.openHouses : [],
    waterfront: listing.waterfront || '',
    photo: typeof listing.photo === 'string' && (listing.photo.startsWith('https://') || listing.photo.startsWith('/')) ? listing.photo : '',
    lat,
    lng,
  };
}

async function withPhotos(listings, options) {
  const next = listings.slice(0, BOARD_CAP).map(publicCard);
  await Promise.all(next.slice(0, PHOTO_CAP).map(async (listing, index) => {
    if (!listing.id || listing.photo) return;
    try {
      const photos = await fetchListingPhotos(listing.id, options);
      if (photos[0]) next[index] = { ...listing, photo: photos[0] };
    } catch {
      // A missing photo leaves the card frame empty. The listing itself still shows.
    }
  }));
  return next.filter(listing => listing.id && listing.listOfficeName);
}

function pack(result) {
  const listings = result.listings || [];
  return {
    available: Boolean(result.available),
    capped: Boolean(result.capped),
    count: Number.isInteger(result.count) ? result.count : listings.length,
    listings,
    hasCoordinates: listings.some(listing => listing.lat != null && listing.lng != null),
  };
}

async function residentialBoard(searches, filters, options) {
  const listings = [];
  const seen = new Set();
  let capped = false;
  for (const input of searches) {
    const result = await searchActiveResidential({ ...input, ...filters, asset: 'residential', transaction: 'sale' }, options);
    if (!result.available) return { available: false, capped: false, listings: [] };
    capped = capped || result.capped;
    for (const row of cardsForPage('residential', result.listings)) {
      if (seen.has(row.id) || listings.length >= BOARD_CAP) continue;
      if (!matches(row, filters)) continue;
      seen.add(row.id);
      listings.push(row);
    }
  }
  return { available: true, capped, listings: await fillMissingCoordinates(await withPhotos(listings, options), options) };
}

async function classBoard(kind, input, filters, options) {
  const result = await searchActiveClass(kind, input, options);
  if (!result.available) return { available: false, capped: false, listings: [] };
  const listings = cardsForPage(kind === 'farm' ? 'land' : 'commercial', result.listings).filter(row => matches(row, filters)).slice(0, BOARD_CAP);
  return { available: true, capped: result.capped, listings: await fillMissingCoordinates(await withPhotos(listings, options), options) };
}

export async function loadAreaBoard(query = {}, options = {}) {
  const type = boardType(query.type);
  const filters = filtersOf(query);
  const chosen = preset(String(query.area || ''), type);
  if (chosen?.kind === 'residential') return pack(await residentialBoard(chosen.searches, filters, options));
  if (chosen?.kind === 'commercial' || chosen?.kind === 'farm') return pack(await classBoard(chosen.kind, chosen.input, filters, options));
  const city = String(query.city || '').trim();
  const community = String(query.community || '').trim();
  if (!city) return { available: false, capped: false, listings: [], hasCoordinates: false };
  if (type === 'commercial') return pack(await classBoard('commercial', { cities: [city], cityPrefix: true, transactions: ['sale', 'lease', 'sale-or-lease'] }, filters, options));
  if (type === 'land') return pack(await classBoard('farm', { cities: [city] }, filters, options));
  return pack(await residentialBoard([{ city, community }], filters, options));
}
