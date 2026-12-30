import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import esbuild from 'esbuild';
import { cardsForPage } from '../lib/area-board.mjs';
import { areaFaqs } from '../lib/area-faqs.mjs';
import { AreaCountLine } from '../lib/area-count-line.mjs';
import { SoldGatePlaceholder } from '../lib/sold-gate.mjs';

const ADDRESS = 'Synthetic 44 Example Street';
const BROKER = 'Synthetic North Fixture Brokerage';
const PRICE = 987654;
const FORMATTED = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(PRICE);

const built = await esbuild.build({
  stdin: {
    contents: `
      export { AreaBoard } from ${JSON.stringify(path.join(process.cwd(), 'components/AreaBoard.tsx'))};
      export { ListingsBrowser } from ${JSON.stringify(path.join(process.cwd(), 'components/ListingsBrowser.tsx'))};
      export { SoldView } from ${JSON.stringify(path.join(process.cwd(), 'components/SoldView.tsx'))};
      export { ActiveClassList } from ${JSON.stringify(path.join(process.cwd(), 'components/ActiveClassList.tsx'))};
      export { BoardSections } from ${JSON.stringify(path.join(process.cwd(), 'components/BoardSections.tsx'))};
      export { ListingFacts } from ${JSON.stringify(path.join(process.cwd(), 'components/ListingFacts.tsx'))};
      export { AgentCompResults } from ${JSON.stringify(path.join(process.cwd(), 'components/AgentCompPanel.tsx'))};
    `,
    resolveDir: process.cwd(),
    sourcefile: 'round25-tags.tsx',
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
const outfile = path.join(process.cwd(), 'node_modules', '.cache', 'prime-round25-tags.mjs');
await fs.mkdir(path.dirname(outfile), { recursive: true });
await fs.writeFile(outfile, built.outputFiles[0].text);
const views = await import(pathToFileURL(outfile).href);

function unmarked(html) {
  const parts = String(html).split(/(<[^>]*>)/);
  const stack = [];
  let out = '';
  const voids = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  for (const part of parts) {
    if (!part.startsWith('<')) {
      if (stack[stack.length - 1] !== true) out += part;
      continue;
    }
    if (part.startsWith('<!') || part.startsWith('<?')) continue;
    if (part.startsWith('</')) {
      stack.pop();
      continue;
    }
    const name = ((part.match(/^<([A-Za-z0-9:-]+)/) || [])[1] || '').toLowerCase();
    const marked = /data-listing-(?:card|count)\b/.test(part);
    const inside = marked || stack[stack.length - 1] === true;
    if (!inside) out += part;
    if (part.endsWith('/>') || voids.has(name)) continue;
    stack.push(inside);
  }
  return out.replace(/&#x27;|&#39;|&apos;/gi, "'").replace(/&amp;/g, '&');
}

function assertTagged(html, needles) {
  const outside = unmarked(html);
  for (const needle of needles) {
    assert.equal(html.includes(needle), true, 'fixture text was not rendered: ' + needle);
    assert.equal(outside.includes(needle), false, needle + ' sits outside data-listing-*');
  }
}

const card = {
  id: 'SYNTH-44',
  address: ADDRESS,
  city: 'Synthetic City',
  listPrice: PRICE,
  beds: 3,
  baths: 2,
  propertyType: 'Residential',
  listOfficeName: BROKER,
  listAgentName: null,
  status: 'Active',
  photo: '',
  lat: 43.1,
  lng: -81.2,
};

test('fixture listing text stays inside data-listing elements on each page type', () => {
  const area = renderToStaticMarkup(createElement(views.AreaBoard, {
    board: { area: 'synthetic', city: 'Synthetic City', type: 'residential' },
    countLabel: 'active listings in Synthetic County.',
    initial: { available: true, capped: false, count: 1, listings: [card], hasCoordinates: true },
  }));
  assertTagged(area, [ADDRESS, BROKER, FORMATTED]);

  const search = renderToStaticMarkup(createElement(views.ListingsBrowser, {
    initial: { city: 'All', asset: 'residential', transaction: 'sale' },
    feed: { available: true, live: true, count: 1, capped: false, reason: 'ok', error: null, listings: [card] },
  }));
  assertTagged(search, [ADDRESS, BROKER, FORMATTED]);

  const detail = renderToStaticMarkup(createElement(views.ListingFacts, { listing: card }));
  assertTagged(detail, [ADDRESS, BROKER, FORMATTED]);

  const soldRow = {
    id: 'SYNTH-44',
    address: ADDRESS,
    city: 'Synthetic City',
    soldPrice: PRICE,
    listPrice: PRICE,
    soldDate: '2026-01-02',
    beds: 3,
    baths: 2,
    daysOnMarket: 10,
    propertyType: 'Residential',
    listOfficeName: BROKER,
    listAgentName: null,
    soldToListPercent: null,
    coordinates: { lat: 43.1, lng: -81.2 },
  };
  const sold = renderToStaticMarkup(createElement(views.SoldView, {
    mode: 'member',
    focus: '',
    query: { city: 'Synthetic City' },
    result: {
      city: 'Synthetic City',
      preset: '90',
      sort: 'sold-desc',
      page: 1,
      pageSize: 20,
      pageCount: 1,
      listings: [soldRow],
      displayable: [soldRow],
      displayableCount: 1,
      feedMatchCount: 1,
      withheld: { attribution: 0, permission: 0, rental: 0 },
      hasNext: false,
      truncated: false,
      filters: {},
      minBaths: null,
      maxBaths: null,
      today: '2026-12-16',
      inquiryCap: 100,
      capped: false,
    },
  }));
  assertTagged(sold, [ADDRESS, BROKER, FORMATTED]);

  const klass = renderToStaticMarkup(createElement(views.ActiveClassList, {
    heading: 'Fixture farms',
    listings: [{ id: 'SYNTH-44', address: ADDRESS, city: 'Synthetic City', listPrice: PRICE, listOfficeName: BROKER }],
  }));
  assertTagged(klass, [ADDRESS, BROKER, FORMATTED]);

  const boards = renderToStaticMarkup(createElement(views.BoardSections, {
    blocks: [{
      namespace: 'fixture',
      disclaimer: 'Listing information is courtesy of the listing brokerage.',
      listings: [{ id: 'SYNTH-44', address: ADDRESS, listOfficeName: BROKER, source_board: 'fixture', licence_type: 'idx' }],
    }],
  }));
  assertTagged(boards, [ADDRESS, BROKER]);

  const comps = renderToStaticMarkup(createElement(views.AgentCompResults, {
    city: 'Synthetic City',
    focus: { id: 'SYNTH-44', address: ADDRESS, city: 'Synthetic City', propertyType: 'Residential', beds: 3, baths: 2, soldDate: '2026-01-02', soldPrice: PRICE, listOfficeName: BROKER },
    result: {
      displayableCount: 1,
      inquiryCap: 100,
      listings: [{ id: 'SYNTH-44', address: ADDRESS, city: 'Synthetic City', propertyType: 'Residential', beds: 3, baths: 2, soldDate: '2026-01-02', soldPrice: PRICE, listOfficeName: BROKER }],
    },
  }));
  assertTagged(comps, [ADDRESS, BROKER, FORMATTED]);

  const count = renderToStaticMarkup(createElement(AreaCountLine, { count: 4242, label: 'active listings in Synthetic County.' }));
  assert.equal(unmarked(count).includes('4242'), false);
  assert.match(count, /data-listing-count="true"/);
});

test('the empty area line appears only when the same count is zero', () => {
  const positive = renderToStaticMarkup(createElement(views.AreaBoard, {
    board: { area: 'huron-farms', city: 'Huron County', type: 'land' },
    countLabel: 'active listings in Huron County.',
    initial: { available: true, capped: false, count: 4, listings: [], hasCoordinates: false },
  }));
  assert.doesNotMatch(positive, /Nothing is listed in this search right now/);
  assert.match(positive, /data-listing-count="true"/);
  assert.match(positive, /<strong>4<\/strong>/);

  const empty = renderToStaticMarkup(createElement(views.AreaBoard, {
    board: { area: 'huron-farms', city: 'Huron County', type: 'land' },
    countLabel: 'active listings in Huron County.',
    initial: { available: true, capped: false, count: 0, listings: [], hasCoordinates: false },
  }));
  assert.match(empty, /Nothing is listed in this search right now/);
  assert.match(empty, /data-map-panel/);
  assert.doesNotMatch(empty, /data-listing-count/);
});

test('a farm subtype still produces a card after the public listing is built', () => {
  const kept = cardsForPage('land', [{ id: 'SYNTH-FARM', propertyType: 'Residential', propertySubType: 'Farm', listOfficeName: BROKER }]);
  assert.equal(kept.length, 1);
  assert.equal(areaFaqs('Waterfront')[0].q, 'What should I know about buying on Lake Huron or Lake Erie?');
  assert.equal(areaFaqs('Grand Bend')[0].q, 'What should I know about buying near the lake in Grand Bend?');
  const homes = renderToStaticMarkup(createElement(SoldGatePlaceholder, { area: 'Byron' }));
  const properties = renderToStaticMarkup(createElement(SoldGatePlaceholder, { area: 'Huron County', noun: 'properties' }));
  assert.match(homes, /See what similar homes sold for/);
  assert.match(properties, /See what similar properties sold for/);
  assert.doesNotMatch(homes + properties, /Sign in free/);
});
