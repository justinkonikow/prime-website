import { knownPlace, normalizeListingSearch, resolveListingsCity, rowMatchesPlace } from './listing-search.mjs';
import { cardMatchesExtraFilters } from './listing-filters.mjs';
import { listingInBounds, resolveListingCoordinates } from './ontario-coordinates.mjs';
import { SYNTHETIC_OPEN_HOUSES, SYNTHETIC_PHOTOS, SYNTHETIC_ROOMS, syntheticDetailListing } from './synthetic-listing.mjs';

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
    region: 'Old North',
    postalCode: 'N6A 1A1',
    listPrice: 500000,
    beds: 3,
    baths: 2,
    propertyType: 'Residential',
    propertySubType: 'Detached',
    transactionType: 'For Sale',
    listOfficeName: 'Synthetic Brokerage',
    listAgentName: 'Synthetic Agent',
    status: 'Active',
    daysOnMarket: 4,
    buildingAreaTotal: 1680,
    livingAreaRange: '1500-2000',
    garageSpaces: 2,
    parkingTotal: 2,
    basement: 'Finished',
    waterfront: 'No',
    openHouse: true,
    openHouses: SYNTHETIC_OPEN_HOUSES,
    lat: 42.98,
    lng: -81.25,
    photo: PHOTO,
  },
  {
    id: 'SYNTHLONDON2',
    listingId: 'SYNTHLONDON2',
    address: '44 Fixture Avenue',
    city: 'London',
    region: 'Byron',
    postalCode: 'N6K 2B2',
    listPrice: 625000,
    beds: 4,
    baths: 3,
    propertyType: 'Residential',
    propertySubType: 'Detached',
    transactionType: 'For Sale',
    listOfficeName: 'Synthetic Brokerage',
    listAgentName: 'Synthetic Agent',
    status: 'Active',
    daysOnMarket: 12,
    buildingAreaTotal: 2100,
    livingAreaRange: '2000-2500',
    garageSpaces: 2,
    parkingTotal: 4,
    basement: 'Walk-Out',
    waterfront: 'No',
    openHouse: false,
    lat: null,
    lng: null,
    photo: '/images/areas/area-byron.jpg',
  },
  {
    id: 'SYNTHLONDON3',
    listingId: 'SYNTHLONDON3',
    address: '18 Fixture Byron Road',
    city: 'London',
    region: 'Byron',
    postalCode: 'N6K 3C3',
    listPrice: 649000,
    beds: 3,
    baths: 2,
    propertyType: 'Residential',
    propertySubType: 'Detached',
    transactionType: 'For Sale',
    listOfficeName: 'Synthetic Brokerage',
    listAgentName: 'Synthetic Agent',
    status: 'Active',
    daysOnMarket: 36,
    buildingAreaTotal: 1420,
    livingAreaRange: '1100-1500',
    garageSpaces: 1,
    parkingTotal: 1,
    basement: 'Separate Entrance',
    waterfront: 'No',
    openHouse: false,
    lat: null,
    lng: null,
    photo: '/images/areas/area-byron.jpg',
  },
  placeRow('SYNTHTHOMAS1', '8 Synthetic Thomas Street', 'St. Thomas', 'St. Thomas', 'N5R 1A1', null, null),
  placeRow('SYNTHKOMOKA1', '5 Synthetic Komoka Road', 'Middlesex Centre', 'Komoka', 'N0L 1R0', 42.958, -81.417),
  placeRow('SYNTHKILW1', '7 Synthetic Kilworth Road', 'Middlesex Centre', 'Kilworth', 'N0L 1R0', 42.971, -81.382),
  placeRow('SYNTHLAMB1', '9 Synthetic Lambeth Road', 'London', 'Lambeth', 'N6P 1A1', 42.912, -81.298),
  placeRow('SYNTHBAY1', '4 Synthetic Bayfield Road', 'Bluewater', 'Bayfield', 'N0M 1G0', 43.561, -81.698),
  placeRow('SYNTHGOD1', '12 Synthetic Harbour Street', 'Goderich', 'Goderich', 'N7A 1A1', 43.742, -81.711),
  placeRow('SYNTHBEND1', '6 Synthetic Bend Street', 'Lambton Shores', 'Grand Bend', 'N0M 1T0', null, null),
  placeRow('SYNTHSTAN1', '9 Synthetic Stanley Street', 'Central Elgin', 'Port Stanley', 'N5L 1A1', 42.666, -81.215),
  placeRow('SYNTHROY1', '3 Synthetic Roy Street', 'Strathroy-Caradoc', 'Strathroy', 'N7G 2A2', null, null),
  placeRow('SYNTHWOOD1', '5 Synthetic Wood Street', 'Woodstock', 'Woodstock', 'N4S 1A1', 43.131, -80.747),
  placeRow('SYNTHSARN1', '7 Synthetic Sarnia Street', 'Sarnia', 'Sarnia', 'N7T 1A1', null, null),
  placeRow('SYNTHSTRAT1', '2 Synthetic Stratford Street', 'Stratford', 'Stratford', 'N5A 1A1', 43.37, -80.982),
  placeRow('SYNTHMARY1', '1 Synthetic Mary Street', 'St. Marys', 'St. Marys', 'N4X 1A1', null, null),
  {
    ...placeRow('SYNTHWATER1', '11 Synthetic Shore Road', 'Lambton Shores', 'Grand Bend', 'N0M 1T0', 43.313, -81.756),
    waterfront: 'Yes',
    listPrice: 1290000,
    photo: '/images/areas/area-waterfront.jpg',
  },
  {
    ...placeRow('SYNTHFARM1', '20 Synthetic Farm Line', 'Huron East', 'Huron East', 'N0M 1A1', 43.55, -81.28),
    propertyType: 'Farm',
    propertySubType: 'Farm',
    listPrice: 1850000,
    photo: '/images/homepage/asset-farms.jpg',
    waterfront: 'No',
  },
  {
    ...placeRow('SYNTHCOMM1', '30 Synthetic Commerce Street', 'London', 'London', 'N6A 2B2', 42.984, -81.245),
    propertyType: 'Commercial',
    propertySubType: 'Retail',
    listPrice: 920000,
    photo: '/images/areas/area-london.jpg',
    waterfront: 'No',
    beds: null,
    baths: null,
  },
  {
    ...placeRow('SYNTHREC1', '14 Synthetic Cottage Lane', 'Norfolk County', 'Long Point', 'N0E 1M0', 42.581, -80.392),
    propertyType: 'Residential',
    propertySubType: 'Cottage',
    listPrice: 875000,
    photo: '/images/communities/poi-norfolk-long-point.jpg',
    waterfront: 'Yes',
  },
];

function placeRow(id, address, city, region, postalCode, lat, lng) {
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
    daysOnMarket: 9,
    buildingAreaTotal: 1500,
    livingAreaRange: '1500-2000',
    garageSpaces: 1,
    parkingTotal: 2,
    basement: 'Finished',
    waterfront: city === 'Grand Bend' || city === 'Bayfield' || city === 'Port Stanley' ? 'Yes' : 'No',
    openHouse: false,
    lat,
    lng,
    photo: PHOTO,
    region,
    postalCode,
  };
}

export function preflightFixturesEnabled(env = process.env) {
  return Boolean(env && env.PRIME_PREFLIGHT_FIXTURES === '1' && env.PRIME_TEST_MODE === '1' && !idxToken(env));
}

function fold(value) {
  return String(value || '').trim().toLowerCase();
}

function classAllowed(row, input = {}) {
  const type = String(row.propertyType || '');
  const asset = String(input.asset || '');
  if (asset === 'commercial' || asset === 'farm' || asset === 'farms_land') return true;
  return type !== 'Farm' && type !== 'Land' && type !== 'Vacant Land' && type !== 'Commercial' && !type.startsWith('Commercial');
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
  const community = fold(input.community);
  if (community) {
    const place = knownPlace(input.community);
    if (place) {
      if (!rowMatchesPlace(feedRow, place)) return false;
    } else if (fold(row.region) !== community && fold(row.city) !== community && !fold(row.address).includes(community)) {
      return false;
    }
  }
  if (!q) return true;
  if (q === 'zzzz-no-match' || q.includes('toronto') || q.includes('brampton')) return false;
  const place = knownPlace(q);
  if (place) return rowMatchesPlace(feedRow, place);
  const hay = fold([row.address, row.city, row.region, row.id, row.postalCode, 'n5x', 'byron', 'london'].join(' '));
  if (q === 'n5x' || q.startsWith('n5x')) return fold(row.city) === 'london';
  if (q === 'byron' || q.includes('london')) return fold(row.city) === 'london';
  return hay.includes(q);
}

function readBounds(input = {}) {
  const west = Number(input.west ?? input.minLng);
  const south = Number(input.south ?? input.minLat);
  const east = Number(input.east ?? input.maxLng);
  const north = Number(input.north ?? input.maxLat);
  if (![west, south, east, north].every(Number.isFinite)) return null;
  if (south >= north || west >= east) return null;
  return { west, south, east, north };
}

function publicFixture(row) {
  const point = resolveListingCoordinates({
    ListingKey: row.id,
    Latitude: row.lat,
    Longitude: row.lng,
    City: row.city,
    CityRegion: row.region,
    PostalCode: row.postalCode,
    UnparsedAddress: row.address,
  }, { precise: Boolean(row.address) });
  const { region, postalCode, ...card } = row;
  return { ...card, cityRegion: region || card.cityRegion || '', postalCode: postalCode || card.postalCode || '', lat: point.lat, lng: point.lng };
}

function detailFixture(row) {
  const card = publicFixture(row);
  if (row.id !== 'SYNTHLONDON1') {
    return {
      ...syntheticDetailListing({
        id: card.id,
        listingId: card.listingId,
        address: card.address,
        listPrice: card.listPrice,
        city: card.city,
        cityRegion: card.cityRegion,
        postalCode: card.postalCode,
        beds: card.beds,
        baths: card.baths,
        lat: card.lat,
        lng: card.lng,
        photo: card.photo,
        listOfficeName: card.listOfficeName,
        listAgentName: card.listAgentName,
      }),
      ...card,
    };
  }
  return {
    ...syntheticDetailListing({
      id: card.id,
      listingId: card.listingId,
      address: card.address,
      city: card.city,
      cityRegion: card.cityRegion || 'Old North',
      postalCode: card.postalCode,
      lat: card.lat,
      lng: card.lng,
      listOfficeName: card.listOfficeName,
      listAgentName: card.listAgentName,
    }),
    ...card,
    listPrice: 689000,
    photo: SYNTHETIC_PHOTOS[0],
  };
}

export function preflightSearch(input = {}) {
  const bounds = readBounds(input);
  const listings = ROWS.filter(row => matches(row, input) && classAllowed(row, input)).map(publicFixture).filter(card => listingInBounds(card, bounds) && cardMatchesExtraFilters(card, input));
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
    listing: detailFixture(listing),
    refreshedAt: null,
    capped: false,
    reason: 'ok',
    error: null,
  };
}

export function preflightPhotos(id) {
  const listing = ROWS.find(row => row.id === id);
  if (!listing) return [];
  if (id === 'SYNTHLONDON1' || id === 'SYNTH-R42') return SYNTHETIC_PHOTOS.slice();
  return [listing.photo, ...SYNTHETIC_PHOTOS.filter(photo => photo !== listing.photo)].slice(0, 8);
}

export function preflightRooms(id) {
  return ROWS.some(row => row.id === id) || id === 'SYNTH-R42' ? SYNTHETIC_ROOMS.slice() : [];
}

export function preflightOpenHouses(id) {
  return ROWS.some(row => row.id === id) || id === 'SYNTH-R42' ? SYNTHETIC_OPEN_HOUSES.slice() : [];
}
