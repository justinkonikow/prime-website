import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import esbuild from 'esbuild';

const built = await esbuild.build({
  stdin: {
    contents: `export { AreaBoard } from ${JSON.stringify(path.join(process.cwd(), 'components/AreaBoard.tsx'))};`,
    resolveDir: process.cwd(),
    sourcefile: 'area-board-test.tsx',
    loader: 'tsx',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-dom', 'maplibre-gl', 'pmtiles'],
  plugins: [{
    name: 'stub-next-link',
    setup(build) {
      build.onResolve({ filter: /^next\/link$/ }, () => ({ path: 'next-link', namespace: 'stub' }));
      build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
        contents: `import { createElement } from 'react';
export default function Link({ href, children, ...rest }) {
  return createElement('a', { ...rest, href: typeof href === 'string' ? href : '#' }, children);
}`,
        loader: 'js',
      }));
    },
  }],
});
const outfile = path.join(process.cwd(), 'node_modules', '.cache', 'prime-area-board-test.mjs');
await fs.mkdir(path.dirname(outfile), { recursive: true });
await fs.writeFile(outfile, built.outputFiles[0].text);
const { AreaBoard } = await import(pathToFileURL(outfile).href);

function card(index, extra = {}) {
  return {
    id: 'SYNTH-' + index,
    address: index === 2 ? null : 'Synthetic ' + index + ' Example Street',
    city: 'Synthetic City',
    listPrice: 1000 + index,
    beds: 3,
    baths: 2,
    listOfficeName: 'Synthetic Brokerage',
    status: 'Active',
    photo: '',
    lat: extra.lat ?? null,
    lng: extra.lng ?? null,
  };
}

function board(listings, hasCoordinates = false) {
  return renderToStaticMarkup(createElement('main', null,
    createElement(AreaBoard, {
      board: { area: 'synthetic', city: 'Synthetic City', type: 'residential' },
      initial: { available: true, capped: false, listings, hasCoordinates },
    }),
    createElement('section', { 'data-area-about': 'true' }, 'About Synthetic Town FAQ'),
  ));
}

test('the listing grid renders before about copy, with search and a first card', () => {
  const html = board([card(1, { lat: 43.1, lng: -81.2 }), ...Array.from({ length: 12 }, (_, index) => card(index + 2, { lat: 43.2, lng: -81.3 }))], true);
  assert.ok(html.indexOf('data-area-grid') < html.indexOf('data-area-about'));
  assert.ok(html.indexOf('Minimum price') < html.indexOf('data-listing-card'));
  assert.ok(html.indexOf('data-listing-card') < html.indexOf('About Synthetic Town'));
  assert.equal((html.match(/class="area-card"/g) || []).length, 12);
  assert.equal((html.match(/<button type="button" data-listing-card="true" data-map-pin="/g) || []).length, 12);
  assert.match(html, /data-listing-card="true" data-map-card="true"/);
  assert.match(html, /Show more/);
  assert.match(html, /data-map-panel/);
  assert.match(html, /data-map-pin="SYNTH-1"/);
  assert.doesNotMatch(html, /data-map-pin="SYNTH-2"/);
  assert.match(html, /© OpenStreetMap contributors/);
  assert.doesNotMatch(html, /area-map|area-pin/);
  assert.match(html, /Listing information is courtesy of the listing brokerage/);
  assert.match(html, /3 Beds · 2 Baths/);
  assert.match(html, /For Sale/);
  assert.match(html, /Open in Full Map Search/);
  assert.equal(html.includes('Synthetic 2 Example Street'), false);
});

test('an empty feed is one line and a withheld street stays off the card', () => {
  const empty = board([]);
  assert.match(empty, /Nothing is listed in this search right now/);
  assert.match(empty, /search-split/);
  assert.match(empty, /data-map-panel/);
  assert.equal((empty.match(/data-listing-card/g) || []).length, 0);
  assert.doesNotMatch(empty, /About the area lifestyle|Springbank Park/);
  const hidden = board([card(2)]);
  assert.match(hidden, /Synthetic City/);
  assert.equal(hidden.includes('Synthetic 2 Example Street'), false);
});

test('area pages keep the grid ahead of the about section', async () => {
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  const water = await fs.readFile('app/waterfront/page.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  assert.ok(pilot.indexOf('<h1') < pilot.indexOf('<AreaBoard'));
  assert.ok(pilot.indexOf('<AreaBoard') < pilot.indexOf('data-area-about'));
  assert.ok(pilot.indexOf('data-area-about') < pilot.indexOf('<AreaFaq'));
  assert.match(pilot, /data-cta-group="hero"/);
  assert.equal((pilot.match(/<SpecialistInquiry/g) || []).length, 1);
  assert.ok(water.indexOf('<AreaBoard') < water.indexOf('data-area-about'));
  assert.match(css, /@media \(max-width: 800px\)[\s\S]*\.area-cards \{ grid-template-columns: 1fr; \}/);
  assert.match(css, /\.area-fold \.hc-lede \{ color: #3c4560; /);
  const place = await fs.readFile('lib/google-place.mjs', 'utf8');
  assert.match(place, /languageCode=en/);
  assert.match(place, /X-Goog-FieldMask': FIELD_MASK/);
  assert.match(place, /const FIELD_MASK = 'rating,userRatingCount,reviews'/);
});
