// Synthetic sold rows for local search, tests and screenshots.
// Addresses and keys are marked synthetic. These are not MLS records.
export const FIXTURE_AS_OF = '2026-12-06';

const CENTERS = {
  London: [42.9849, -81.2453],
  'London South': [42.94, -81.27],
  'St. Thomas': [42.778, -81.193],
  Sarnia: [42.9745, -82.4066],
  'Grand Bend': [43.312, -81.756],
  Forest: [43.1, -81.99],
  Exeter: [43.35, -81.477],
  Dashwood: [43.32, -81.55],
};

const STREETS = ['Richmond St', 'Wonderland Rd', 'Commissioners Rd', 'Oxford St', 'Adelaide St', 'Highbury Ave', 'Fanshawe Park Rd', 'Wharncliffe Rd'];
const OFFICES = ['Synthetic North Brokerage', 'Synthetic River Brokerage', 'Synthetic Elm Brokerage'];
const AGENTS = ['Synthetic Agent A', 'Synthetic Agent B', 'Synthetic Agent C'];
const RESIDENTIAL = ['Residential', 'Residential Freehold', 'Residential Condo & Other'];

function addDays(iso, days) {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function row(partial) {
  const close = partial.CloseDate;
  return {
    MlsStatus: 'Sold',
    TransactionType: 'For Sale',
    InternetEntireListingDisplayYN: true,
    InternetAddressDisplayYN: true,
    ListingContractDate: close ? addDays(close, -21) : '2026-01-01',
    PropertyType: 'Residential',
    ListOfficeName: OFFICES[0],
    ListAgentFullName: AGENTS[0],
    BedroomsTotal: 3,
    BathroomsTotalInteger: 2,
    DaysOnMarket: 18,
    ...partial,
  };
}

function cluster(key, label, count, { city, region, startDay, span, priceBase, office = true }) {
  const [lat, lng] = CENTERS[label] || CENTERS.London;
  const rows = [];
  for (let index = 0; index < count; index++) {
    const when = addDays(FIXTURE_AS_OF, startDay + (index % span));
    const price = priceBase + (index % 17) * 25000;
    const jitter = salt => {
      const value = Math.sin(index * 12.9898 + salt) * 43758.5453;
      return value - Math.floor(value);
    };
    const pointLat = lat + (jitter(1.7) - 0.5) * 0.16;
    const pointLng = lng + (jitter(4.2) - 0.5) * 0.22;
    rows.push(row({
      ListingKey: `SYN-${key}-${String(index + 1).padStart(4, '0')}`,
      UnparsedAddress: `Synthetic ${100 + index} ${STREETS[index % STREETS.length]}`,
      City: city,
      CityRegion: region,
      CloseDate: when,
      ClosePrice: price,
      ListPrice: price + 15000,
      BedroomsTotal: (index % 5) + 1,
      BathroomsTotalInteger: (index % 3) + 1,
      DaysOnMarket: (index % 40) + 4,
      PropertyType: RESIDENTIAL[index % RESIDENTIAL.length],
      ListOfficeName: office ? OFFICES[index % OFFICES.length] : '',
      ListAgentFullName: office ? AGENTS[index % AGENTS.length] : null,
      Latitude: pointLat,
      Longitude: pointLng,
    }));
  }
  return rows;
}

export function buildSoldFixture() {
  return [
    // 160 London sales inside the 90 days before 2026-12-06, plus variants below.
    ...cluster('LON', 'London', 160, { city: 'London', startDay: -80, span: 70, priceBase: 420000 }),
    ...cluster('LSX', 'London South', 2, { city: 'London South', startDay: -20, span: 10, priceBase: 510000 }),
    ...[0, 1, 2, 3].map(index => row({
      ListingKey: `SYN-NOPRICE-${index + 1}`,
      UnparsedAddress: `Synthetic ${20 + index} Missing Price Cres`,
      City: 'London',
      CloseDate: addDays(FIXTURE_AS_OF, -15 - index),
      ClosePrice: null,
      ListPrice: 600000,
      Latitude: 42.99,
      Longitude: -81.23 - index * 0.01,
    })),
    ...[0, 1, 2].map(index => row({
      ListingKey: `SYN-NOADDR-${index + 1}`,
      UnparsedAddress: `Synthetic hidden ${index + 1}`,
      City: 'London',
      InternetAddressDisplayYN: false,
      CloseDate: addDays(FIXTURE_AS_OF, -12 - index),
      ClosePrice: 455000 + index * 10000,
      ListPrice: 470000,
      Latitude: 42.97,
      Longitude: -81.22,
    })),
    ...cluster('OLD', 'London', 30, { city: 'London', startDay: -200, span: 40, priceBase: 390000 }),
    ...cluster('BARE', 'London', 10, { city: 'London', startDay: -30, span: 20, priceBase: 610000, office: false }),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(index => row({
      ListingKey: `SYN-HIDDEN-${index + 1}`,
      UnparsedAddress: `Synthetic withheld ${index + 1}`,
      City: 'London',
      InternetEntireListingDisplayYN: false,
      CloseDate: addDays(FIXTURE_AS_OF, -10),
      ClosePrice: 500000,
      ListPrice: 520000,
    })),
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(index => row({
      ListingKey: `SYN-LEASE-${index + 1}`,
      UnparsedAddress: `Synthetic rental ${index + 1}`,
      City: 'London',
      TransactionType: 'For Lease',
      MlsStatus: 'Leased',
      CloseDate: addDays(FIXTURE_AS_OF, -8),
      ClosePrice: 2200,
      ListPrice: 2400,
    })),
    ...[0, 1, 2, 3, 4, 5].map(index => row({
      ListingKey: `SYN-COM-${index + 1}`,
      UnparsedAddress: `Synthetic commercial ${index + 1}`,
      City: 'London',
      PropertyType: 'Commercial',
      CloseDate: addDays(FIXTURE_AS_OF, -18),
      ClosePrice: 900000,
      ListPrice: 950000,
    })),
    ...cluster('STT', 'St. Thomas', 20, { city: 'St. Thomas', startDay: -40, span: 30, priceBase: 360000 }),
    ...cluster('GB', 'Grand Bend', 10, { city: 'Lambton Shores', region: 'Grand Bend', startDay: -50, span: 40, priceBase: 740000 }),
    ...cluster('FOR', 'Forest', 8, { city: 'Lambton Shores', region: 'Forest', startDay: -45, span: 30, priceBase: 430000 }),
    ...cluster('EX', 'Exeter', 8, { city: 'South Huron', region: 'Exeter', startDay: -35, span: 25, priceBase: 480000 }),
    ...cluster('DASH', 'Dashwood', 5, { city: 'South Huron', region: 'Dashwood', startDay: -28, span: 20, priceBase: 410000 }),
    row({
      ListingKey: 'SYN-NOTLONDON-1',
      UnparsedAddress: 'Synthetic 1 Other Place',
      City: 'Londonderry',
      CloseDate: addDays(FIXTURE_AS_OF, -6),
      ClosePrice: 300000,
      ListPrice: 310000,
      Latitude: 54.99,
      Longitude: -7.3,
    }),
  ];
}

export const FIXTURE_EXPECTATIONS = {
  asOf: FIXTURE_AS_OF,
  london90DayDisplayable: 160 + 2 + 4 + 3,
  grandBend: 10,
  exeter: 8,
};
