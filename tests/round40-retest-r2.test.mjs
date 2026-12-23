import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import esbuild from 'esbuild';
import { activeListingQuery, searchActiveListings } from '../lib/active-listings.mjs';
import { buyerMapState, closeMapPreview, switchMapView } from '../lib/map-search.mjs';
import { canadianMonthlyPayment, canadianMonthlyRate, mortgagePrincipal } from '../lib/mortgage.mjs';

const NOW = Date.parse('2026-12-18T15:00:00Z');

const built = await esbuild.build({
  stdin: {
    contents: `
      export { ListingsBrowser } from ${JSON.stringify(path.join(process.cwd(), 'components/ListingsBrowser.tsx'))};
      export { ListingActions } from ${JSON.stringify(path.join(process.cwd(), 'components/ListingActions.tsx'))};
      export { ListingGallery } from ${JSON.stringify(path.join(process.cwd(), 'components/ListingGallery.tsx'))};
      export { MortgageEstimate } from ${JSON.stringify(path.join(process.cwd(), 'components/MortgageEstimate.tsx'))};
    `,
    resolveDir: process.cwd(),
    sourcefile: 'round40-retest.tsx',
    loader: 'tsx',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-dom', 'maplibre-gl', 'pmtiles'],
  plugins: [{
    name: 'stub-next',
    setup(build) {
      build.onResolve({ filter: /^next\/(link|navigation)$/ }, args => ({ path: args.path, namespace: 'stub' }));
      build.onLoad({ filter: /.*/, namespace: 'stub' }, args => ({
        contents: args.path === 'next/navigation'
          ? 'export function useRouter() { return { push() {}, replace() {} }; }'
          : `import { createElement } from 'react';
export default function Link({ href, children, ...rest }) {
  return createElement('a', { ...rest, href: typeof href === 'string' ? href : '#' }, children);
}`,
        loader: 'js',
      }));
    },
  }],
});
const outfile = path.join(process.cwd(), 'node_modules', '.cache', 'prime-round40-retest.mjs');
await fs.mkdir(path.dirname(outfile), { recursive: true });
await fs.writeFile(outfile, built.outputFiles[0].text);
const views = await import(pathToFileURL(outfile).href);

const card = {
  id: 'SYNTH-MAP-1',
  address: '18 Synthetic Crescent',
  city: 'London',
  listPrice: 512000,
  beds: 3,
  baths: 2,
  propertyType: 'Residential',
  transactionType: 'For Sale',
  listOfficeName: 'Synthetic North Fixture Brokerage',
  listAgentName: null,
  lat: 42.98,
  lng: -81.25,
};

test('search filters keep Search after the last field and List Map beside results', async () => {
  const html = renderToStaticMarkup(createElement(views.ListingsBrowser, {
    initial: { city: 'All', asset: 'residential', transaction: 'sale', view: 'list' },
    feed: { available: true, live: true, count: 1, capped: false, reason: 'ok', error: null, listings: [card] },
  }));
  const baths = html.indexOf('Minimum bathrooms');
  const search = html.indexOf('>Search</button>');
  assert.ok(baths > 0);
  assert.ok(search > 0);
  assert.ok(search < baths);
  assert.match(html, /results-head/);
  assert.match(html, /view-toggle/);
  assert.match(html, />List</);
  assert.match(html, />Map</);
  assert.doesNotMatch(html, /class="search-view"/);
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  const home = await fs.readFile('components/HomeSearch.tsx', 'utf8');
  const buyers = await fs.readFile('app/buyers/page.tsx', 'utf8');
  const listings = await fs.readFile('app/listings/page.tsx', 'utf8');
  const featured = await fs.readFile('app/featured-listings/page.tsx', 'utf8');
  assert.match(browser, /initial\.view === 'map'/);
  assert.doesNotMatch(home, /Explore on Map/);
  assert.match(home, /Map Search/);
  assert.match(home, /\/listings\/\?view=map/);
  assert.match(buyers, /HomeSearch/);
  assert.match(listings, /ListingsBrowser/);
  assert.match(featured, /ListingsBrowser/);
  assert.doesNotMatch(browser + home + buyers, /\u2014|\u2013/);
});

test('map viewport and filters survive preview close and view switches', () => {
  const start = buyerMapState({
    view: 'map',
    q: 'Synthetic',
    city: 'London',
    asset: 'residential',
    transaction: 'sale',
    minPrice: '400000',
    mapLat: '42.981',
    mapLng: '-81.249',
    mapZoom: '10.5',
    previewId: 'SYNTH-MAP-1',
  });
  const closed = closeMapPreview(start);
  assert.equal(closed.previewId, null);
  assert.deepEqual(closed.viewport, { lat: 42.981, lng: -81.249, zoom: 10.5 });
  assert.equal(closed.filters.city, 'London');
  assert.equal(closed.filters.q, 'Synthetic');
  assert.equal(closed.filters.minPrice, '400000');
  const listed = switchMapView(closed, 'list');
  const mapped = switchMapView(listed, 'map');
  assert.equal(mapped.view, 'map');
  assert.deepEqual(mapped.viewport, closed.viewport);
  assert.deepEqual(mapped.filters, closed.filters);
});

test('bounding box queries use AMPRE coordinates and never tolower', async () => {
  const filter = activeListingQuery({
    asset: 'residential',
    transaction: 'sale',
    north: '43.1',
    south: '42.8',
    east: '-81.0',
    west: '-81.4',
  }).get('$filter');
  assert.match(filter, /Latitude ge 42\.8 and Latitude le 43\.1 and Longitude ge -81\.4 and Longitude le -81/);
  assert.equal(filter.includes('tolower('), false);
  const alias = activeListingQuery({
    minLat: '42.9',
    maxLat: '43.05',
    minLng: '-81.4',
    maxLng: '-81.1',
  }).get('$filter');
  assert.match(alias, /Latitude ge 42\.9 and Latitude le 43\.05/);
  assert.equal(alias.includes('tolower('), false);
  const place = activeListingQuery({
    city: 'Grand Bend',
    north: '43.4',
    south: '43.2',
    east: '-81.6',
    west: '-81.9',
  }).get('$filter');
  assert.match(place, /Latitude ge 43\.2/);
  assert.equal(place.includes('tolower('), false);
  const rows = [
    {
      ListingKey: 'INSIDE1',
      ListingId: 'INSIDE1',
      StandardStatus: 'Active',
      MlsStatus: 'Active',
      TransactionType: 'For Sale',
      PropertyType: 'Residential',
      InternetEntireListingDisplayYN: true,
      InternetAddressDisplayYN: true,
      ListOfficeName: 'Synthetic North Fixture Brokerage',
      ListPrice: 410000,
      UnparsedAddress: '4 Synthetic Inside Street',
      StreetNumber: '4',
      StreetName: 'Synthetic Inside',
      City: 'London',
      Latitude: 42.98,
      Longitude: -81.25,
      ModificationTimestamp: new Date(NOW).toISOString(),
    },
    {
      ListingKey: 'OUTSIDE1',
      ListingId: 'OUTSIDE1',
      StandardStatus: 'Active',
      MlsStatus: 'Active',
      TransactionType: 'For Sale',
      PropertyType: 'Residential',
      InternetEntireListingDisplayYN: true,
      InternetAddressDisplayYN: true,
      ListOfficeName: 'Synthetic North Fixture Brokerage',
      ListPrice: 420000,
      UnparsedAddress: '9 Synthetic Outside Street',
      StreetNumber: '9',
      StreetName: 'Synthetic Outside',
      City: 'London',
      Latitude: 43.4,
      Longitude: -81.25,
      ModificationTimestamp: new Date(NOW).toISOString(),
    },
  ];
  const result = await searchActiveListings(
    { asset: 'residential', transaction: 'sale', north: '43.1', south: '42.8', east: '-81.0', west: '-81.4' },
    {
      env: { AMPRE_IDX_TOKEN: 'synthetic-token' },
      now: NOW,
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        headers: { get: name => name.toLowerCase() === 'date' ? new Date(NOW).toUTCString() : null },
        json: async () => ({ value: rows, '@odata.count': rows.length }),
      }),
    },
  );
  assert.equal(result.available, true);
  assert.deepEqual(result.listings.map(row => row.id), ['INSIDE1']);
  const source = await fs.readFile('lib/active-listings.mjs', 'utf8');
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  const canvas = await fs.readFile('components/MapCanvas.tsx', 'utf8');
  assert.match(browser, /Search this area/);
  assert.match(browser, /View full listing/);
  assert.match(browser, /listingCardAttribution/);
  assert.doesNotMatch(browser, /Listing brokerage:/);
  assert.match(canvas, /LONDON_HOME_VIEW/);
  assert.match(canvas, /pmtiles/);
  assert.doesNotMatch(source, /tolower\(/);
});

test('ask about this home hides showing fields until Book a showing', () => {
  const html = renderToStaticMarkup(createElement(views.ListingActions, {
    listingId: 'SYNTH-MAP-1',
    city: 'London',
    address: '18 Synthetic Crescent',
    specialist: { label: 'Residential', email: 'info@primebrokerage.ca', contact: 'PRIME team' },
  }));
  assert.match(html, /Ask a question/);
  assert.match(html, /Book a showing/);
  assert.match(html, /Request property details/);
  assert.match(html, /checked=""[^>]*value="question"|value="question"[^>]*checked/);
  assert.match(html, /Send question/);
  assert.doesNotMatch(html, /Requested day/);
  assert.doesNotMatch(html, /Preferred time/);
  assert.doesNotMatch(html, /Send to PRIME/);
});

test('photo gallery anchors Previous and Next on the photo frame', async () => {
  const html = renderToStaticMarkup(createElement(views.ListingGallery, {
    photos: ['https://example.invalid/synth-1.jpg', 'https://example.invalid/synth-2.jpg'],
  }));
  assert.match(html, /listing-hero/);
  assert.match(html, /listing-prev/);
  assert.match(html, /listing-next/);
  assert.match(html, /aria-label="Previous photo"/);
  assert.match(html, /aria-label="Next photo"/);
  assert.match(html, /1 \/ 2/);
  const gallery = await fs.readFile('components/ListingGallery.tsx', 'utf8');
  const css = await fs.readFile('src/responsive.css', 'utf8');
  assert.match(gallery, /ArrowLeft/);
  assert.match(gallery, /ArrowRight/);
  assert.match(css, /\.listing-hero \{[^}]*aspect-ratio: 4 \/ 3/);
  assert.match(css, /\.listing-prev \{ left: 12px; \}/);
  assert.match(css, /\.listing-next \{ right: 12px; \}/);
  assert.match(css, /\.listing-nav \{[^}]*top: 50%/);
});

test('Canadian mortgage helper uses semi-annual compounding', async () => {
  const rate = canadianMonthlyRate(4.75);
  const expectedRate = Math.pow(1 + 0.0475 / 2, 1 / 6) - 1;
  assert.equal(rate, expectedRate);
  const principal = mortgagePrincipal(500000, 20, 'percent');
  assert.equal(principal, 400000);
  const payment = canadianMonthlyPayment(principal, 4.75, 25);
  const n = 300;
  const expected = 400000 * expectedRate * Math.pow(1 + expectedRate, n) / (Math.pow(1 + expectedRate, n) - 1);
  assert.equal(payment, expected);
  assert.ok(payment > 2200 && payment < 2400);
  assert.equal(canadianMonthlyPayment(120000, 0, 25), 400);
  const html = renderToStaticMarkup(createElement(views.MortgageEstimate, { price: 500000 }));
  assert.match(html, /Monthly payment estimate/);
  assert.match(html, /4\.75|value="4.75"/);
  assert.match(html, /Estimate only, not mortgage advice. Taxes, condo fees, and mortgage insurance are not included./);
  const detail = await fs.readFile('app/listings/[key]/page.tsx', 'utf8');
  assert.match(detail, /MortgageEstimate/);
  assert.match(detail, /For Lease/);
  assert.doesNotMatch(html + detail, /\u2014/);
});
