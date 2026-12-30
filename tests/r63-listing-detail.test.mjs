import assert from 'node:assert/strict';
import test from 'node:test';
import { DETAIL_SELECT, communityHref, mapListingRooms, mapOpenHouses, soldPriceDelta } from '../lib/listing-detail.mjs';
import { fetchListingOpenHouses, fetchListingPhotos, fetchListingRooms, getActiveResidentialListing, listingMediaRequestUrl } from '../lib/active-listings.mjs';
import { businessDayChoices } from '../lib/call-times.mjs';
import { cmhcPremiumRate, monthlyHousingCost, ontarioLandTransferTax } from '../lib/mortgage.mjs';
import { getMemberSoldListing } from '../lib/sold-search.mjs';
import { syntheticDetailListing, syntheticSimilarListings, SYNTHETIC_PHOTOS, SYNTHETIC_ROOMS } from '../lib/synthetic-listing.mjs';

const NOW = Date.parse('2026-12-16T15:00:00Z');

function listing(overrides = {}) {
  return {
    ListingKey: 'DETAILKEY1',
    ListingId: 'XDETAIL1',
    StandardStatus: 'Active',
    MlsStatus: 'Active',
    TransactionType: 'For Sale',
    PropertyType: 'Residential',
    PropertySubType: 'Detached',
    InternetEntireListingDisplayYN: true,
    InternetAddressDisplayYN: true,
    ListOfficeName: 'Synthetic Brokerage',
    ListAgentFullName: 'Synthetic Agent',
    ListPrice: 689000,
    UnparsedAddress: '18 Synthetic Crescent',
    City: 'London',
    CityRegion: 'Byron',
    PostalCode: 'N6K 1A1',
    BedroomsTotal: 3,
    BathroomsTotalInteger: 3,
    PublicRemarks: 'Bright detached family home with a finished basement.',
    TaxAnnualAmount: 4280,
    DaysOnMarket: 12,
    ModificationTimestamp: new Date(NOW).toISOString(),
    Latitude: 42.958,
    Longitude: -81.332,
    ...overrides,
  };
}

test('detail select asks for the rich Property fields and detail photos request 40 images', () => {
  for (const field of ['PublicRemarks', 'VirtualTourURLUnbranded', 'TaxAnnualAmount', 'ParkingTotal', 'LotSizeDimensions', 'DaysOnMarket', 'YearBuilt']) {
    assert.equal(DETAIL_SELECT.split(',').includes('GarageSpaces'), false);
    assert.match(DETAIL_SELECT, new RegExp(field));
  }
  const media = decodeURIComponent(listingMediaRequestUrl('DETAILKEY1'));
  assert.match(media, /\$top=40/);
  assert.match(media, /MediaCategory/);
});

test('detail lookup falls back to the card select and logs only the field error', async () => {
  const errors = [];
  const original = console.error;
  console.error = (...args) => { errors.push(args.map(String).join(' ')); };
  const calls = [];
  try {
    const result = await getActiveResidentialListing('DETAILKEY1', {
      env: { AMPRE_IDX_TOKEN: 'fixture-token' },
      now: NOW,
      fetchImpl: async url => {
        const decoded = decodeURIComponent(String(url));
        calls.push(decoded);
        if (decoded.includes('PublicRemarks')) {
          return {
            ok: false,
            status: 400,
            headers: { get: () => new Date(NOW).toUTCString() },
            json: async () => ({ error: { message: 'Could not find a property named PublicRemarks on type Property' }, value: [{ UnparsedAddress: 'SECRET ADDRESS' }] }),
          };
        }
        if (decoded.includes('PropertyRooms') || decoded.includes('OpenHouse')) {
          return { ok: true, status: 200, headers: { get: () => new Date(NOW).toUTCString() }, json: async () => ({ value: [] }) };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => new Date(NOW).toUTCString() },
          json: async () => listing(),
        };
      },
    });
    assert.equal(result.listing && result.listing.id, 'DETAILKEY1');
    assert.equal(result.listing && result.listing.publicRemarks, 'Bright detached family home with a finished basement.');
    assert.ok(calls.some(url => url.includes('PublicRemarks')));
    assert.ok(errors.some(line => line.includes('Could not find a property named PublicRemarks')));
    assert.equal(errors.some(line => line.includes('SECRET ADDRESS') || line.includes('18 Synthetic Crescent')), false);
  } finally {
    console.error = original;
  }
});

test('rooms and open houses map cleanly and ignore unrelated rows', async () => {
  assert.deepEqual(mapListingRooms([{ ListingKey: 'DETAILKEY1', ListPrice: 1 }]), []);
  assert.equal(mapListingRooms([{ RoomType: 'Kitchen', RoomLevel: 'Main', RoomLength: 4, RoomWidth: 3 }])[0].dimensions, '4 x 3');
  assert.equal(mapOpenHouses([{ OpenHouseDate: '2026-12-01' }], '2026-12-16').length, 0);
  assert.equal(mapOpenHouses([{ OpenHouseDate: '2027-01-10', OpenHouseStartTime: '2027-01-10T14:00:00', OpenHouseEndTime: '2027-01-10T16:00:00' }], '2026-12-16')[0].start, '14:00');
  const rooms = await fetchListingRooms('DETAILKEY1', {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    fetchImpl: async () => ({ ok: false, status: 404, json: async () => ({}) }),
  });
  const houses = await fetchListingOpenHouses('DETAILKEY1', {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    fetchImpl: async () => { throw new Error('offline'); },
  });
  assert.deepEqual(rooms, []);
  assert.deepEqual(houses, []);
});

test('detail photos keep the document filter and can return more than 12 images', async () => {
  const photos = await fetchListingPhotos('DETAILKEY1', {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        ListingKey: 'DETAILKEY1',
        Media: [
          { MediaURL: 'https://cdn.example/schedule.jpg', Order: 0, MediaCategory: 'Photo', ShortDescription: 'Schedule B deposit clause' },
          ...Array.from({ length: 16 }, (_, index) => ({
            MediaURL: 'https://cdn.example/photo-' + index + '.jpg',
            Order: index + 1,
            MediaCategory: 'Photo',
            ImageSizeDescription: 'Largest',
          })),
        ],
      }),
    }),
  });
  assert.equal(photos.length, 16);
  assert.equal(photos.some(url => url.includes('schedule')), false);
});

test('synthetic detail fixture is rich enough for the HouseSigma layout', () => {
  const listing = syntheticDetailListing();
  assert.equal(SYNTHETIC_PHOTOS.length, 8);
  assert.equal(SYNTHETIC_ROOMS.length, 8);
  assert.equal(syntheticSimilarListings().length, 3);
  assert.ok(listing.publicRemarks.length > 80);
  assert.equal(listing.openHouses.length, 1);
  assert.equal(listing.taxAnnualAmount, 4280);
  assert.equal(communityHref('London', 'Byron').href, '/london/byron/');
});

test('showing chips skip Ontario holidays and mortgage estimates include CMHC and land transfer tax', () => {
  const days = businessDayChoices(new Date('2026-12-23T15:00:00Z'), 5);
  assert.deepEqual(days.map(day => day.iso), ['2026-12-23', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']);
  assert.equal(cmhcPremiumRate(500000, 5), 0.04);
  assert.equal(cmhcPremiumRate(500000, 20), 0);
  assert.equal(Math.round(ontarioLandTransferTax(500000)), 6475);
  const estimate = monthlyHousingCost({ price: 500000, down: 10, mode: 'percent', rate: 4.75, years: 25, taxAnnual: 4280, condoFee: 0 });
  assert.ok(estimate && estimate.premium > 0);
  assert.ok(estimate.total > estimate.principalAndInterest);
});

test('sold detail stays behind a member session and reports the sold versus list delta', async () => {
  await assert.rejects(() => getMemberSoldListing('SYN-LON-0001', { session: null }), error => error.status === 401);
  const session = {
    role: 'reviewer',
    purpose: 'compliance-review',
    lastActivityAt: Date.now(),
    expiresAt: Date.now() + 60_000,
    cities: ['London'],
  };
  const result = await getMemberSoldListing('SYN-LON-0001', { session, env: { SOLD_SEARCH_SOURCE: 'fixture' } });
  assert.equal(result.listing && result.listing.id, 'SYN-LON-0001');
  assert.equal(result.listing && result.listing.photos.length, 8);
  assert.match(soldPriceDelta(result.listing.soldPrice, result.listing.listPrice).label, /under asking|over asking|at asking/);
});

test('sold detail photo lookup keeps literal dollar signs and the document filter', async () => {
  const session = {
    role: 'reviewer',
    purpose: 'compliance-review',
    lastActivityAt: Date.now(),
    expiresAt: Date.now() + 60_000,
    cities: ['London'],
  };
  const calls = [];
  const result = await getMemberSoldListing('SOLDKEY1', {
    session,
    env: { SOLD_SEARCH_SOURCE: 'live', VOW_MEMBER_DISPLAY_APPROVED: '1', TREB_VOW_TOKEN: 'fixture-token' },
    fetchImpl: async url => {
      const decoded = decodeURIComponent(String(url));
      calls.push(decoded);
      if (decoded.includes('PropertyRooms')) {
        return { ok: true, status: 200, headers: { get: () => new Date().toUTCString() }, json: async () => ({ value: [] }) };
      }
      if (decoded.includes('$expand=Media')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => new Date().toUTCString() },
          json: async () => ({
            ListingKey: 'SOLDKEY1',
            Media: [
              { MediaURL: 'https://cdn.example/schedule.jpg', Order: 0, MediaCategory: 'Photo', ShortDescription: 'Schedule B deposit clause' },
              { MediaURL: 'https://cdn.example/house.jpg', Order: 1, MediaCategory: 'Photo', ImageSizeDescription: 'Largest' },
            ],
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        headers: { get: () => new Date().toUTCString() },
        json: async () => ({
          ListingKey: 'SOLDKEY1',
          ListingId: 'SOLDKEY1',
          MlsStatus: 'Sold',
          TransactionType: 'For Sale',
          PropertyType: 'Residential',
          InternetEntireListingDisplayYN: true,
          InternetAddressDisplayYN: true,
          UnparsedAddress: '18 Synthetic Crescent',
          City: 'London',
          ClosePrice: 670000,
          ListPrice: 689000,
          CloseDate: '2026-12-01',
          ListingContractDate: '2026-11-01',
          ListOfficeName: 'Synthetic Brokerage',
          PublicRemarks: 'Bright detached family home with a finished basement.',
        }),
      };
    },
  });
  assert.equal(calls.some(url => url.includes('%24')), false);
  assert.equal(calls.some(url => url.includes('$top=40')), true);
  assert.deepEqual(result.listing && result.listing.photos, ['https://cdn.example/house.jpg']);
});
