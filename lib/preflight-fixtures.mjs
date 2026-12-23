import { knownPlace, normalizeListingSearch, resolveListingsCity, rowMatchesPlace } from './listing-search.mjs';

function idxToken(env = process.env) {
  return typeof env.AMPRE_IDX_TOKEN === 'string' ? env.AMPRE_IDX_TOKEN.trim() : '';
}

const PHOTO = '/images/areas/area-london.jpg';

const ROWS = [
  {
    id: 'SYNTHLONDON1',
    listingId: 'SYNTHLONDON1',
    address: '12 Synthetic Street',
    city: 'London',
    listPrice: 500000,
    beds: 3,
    baths: 2,
    propertyType: 'Residential',
    propertySubType: 'Detached',
    transactionType: 'For Sale',
    listOfficeName: 'Synthetic Brokerage',
    listAgentName: 'Synthetic Agent',
    status: 'Active',
    lat: 42.98,
    lng: -81.25,
    photo: PHOTO,
  },
  {
    id: 'SYNTHLONDON2',
    listingId: 'SYNTHLONDON2',
    address: '44 Fixture Avenue',
    city: 'London',
    listPrice: 625000,
    beds: 4,
    baths: 3,
    propertyType: 'Residential',
    propertySubType: 'Detached',
    transactionType: 'For Sale',
    listOfficeName: 'Synthetic Brokerage',
    listAgentName: 'Synthetic Agent',
    status: 'Active',
    lat: 42.99,
    lng: -81.24,
    photo: '/images/areas/area-byron.jpg',
  },
  placeRow('SYNTHTHOMAS1', '8 Synthetic Thomas Street', 'St. Thomas', 'St. Thomas'),
  placeRow('SYNTHBAY1', '4 Synthetic Bayfield Road', 'Bluewater', 'Bayfield'),
  placeRow('SYNTHBEND1', '6 Synthetic Bend Street', 'Lambton Shores', 'Grand Bend'),
  placeRow('SYNTHSTAN1', '9 Synthetic Stanley Street', 'Central Elgin', 'Port Stanley'),
  placeRow('SYNTHROY1', '3 Synthetic Roy Street', 'Strathroy-Caradoc', 'Strathroy'),
  placeRow('SYNTHWOOD1', '5 Synthetic Wood Street', 'Woodstock', 'Woodstock'),
  placeRow('SYNTHSARN1', '7 Synthetic Sarnia Street', 'Sarnia', 'Sarnia'),
  placeRow('SYNTHSTRAT1', '2 Synthetic Stratford Street', 'Stratford', 'Stratford'),
  placeRow('SYNTHMARY1', '1 Synthetic Mary Street', 'St. Marys', 'St. Marys'),
];

function placeRow(id, address, city, region) {
  return {
    id,
    listingId: id,
    address,
    city,
    listPrice: 450000,
    beds: 3,
    baths: 2,
    propertyType: 'Residential',
    propertySubType: 'Detached',
    transactionType: 'For Sale',
    listOfficeName: 'Synthetic Brokerage',
    listAgentName: 'Synthetic Agent',
    status: 'Active',
    lat: 42.9,
    lng: -81.3,
    photo: PHOTO,
    region,
  };
}

export function preflightFixturesEnabled(env = process.env) {
  return Boolean(env && env.PRIME_PREFLIGHT_FIXTURES === '1' && env.PRIME_TEST_MODE === '1' && !idxToken(env));
}

function fold(value) {
  return String(value || '').trim().toLowerCase();
}

function matches(row, input = {}) {
  const q = fold(normalizeListingSearch(input.q || '').query || input.q);
  const city = fold(resolveListingsCity({ q: input.q || '', city: input.city || '' }));
  const feedRow = { City: row.city, CityRegion: row.region || row.city, UnparsedAddress: row.address };
  if (city && city !== 'all' && city !== 'all ontario') {
    const place = knownPlace(city);
    if (place) {
      if (!rowMatchesPlace(feedRow, place)) return false;
    } else if (fold(row.city) !== city) return false;
  }
  if (!q) return true;
  if (q === 'zzzz-no-match' || q.includes('toronto') || q.includes('brampton')) return false;
  const place = knownPlace(q);
  if (place) return rowMatchesPlace(feedRow, place);
  const hay = fold([row.address, row.city, row.region, row.id, 'n5x', 'byron', 'london'].join(' '));
  if (q === 'n5x' || q.startsWith('n5x')) return fold(row.city) === 'london';
  if (q === 'byron' || q.includes('london')) return fold(row.city) === 'london';
  return hay.includes(q);
}

export function preflightSearch(input = {}) {
  const listings = ROWS.filter(row => matches(row, input)).map(row => {
    const { region, ...card } = row;
    return card;
  });
  return {
    available: true,
    live: listings.length > 0,
    count: listings.length,
    listings,
    listing: null,
    refreshedAt: null,
    capped: false,
    feedMatchCount: listings.length,
    reason: listings.length ? 'ok' : 'empty',
    error: null,
  };
}

export function preflightListing(id) {
  const listing = ROWS.find(row => row.id === id) || null;
  if (!listing) {
    return {
      available: true,
      live: false,
      count: 0,
      listings: [],
      listing: null,
      refreshedAt: null,
      capped: false,
      reason: 'empty',
      error: 'That listing is not available.',
    };
  }
  return {
    available: true,
    live: true,
    count: 1,
    listings: [],
    listing: { ...listing },
    refreshedAt: null,
    capped: false,
    reason: 'ok',
    error: null,
  };
}

export function preflightPhotos(id) {
  const listing = ROWS.find(row => row.id === id);
  return listing ? [listing.photo] : [];
}
