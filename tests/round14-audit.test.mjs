import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import esbuild from 'esbuild';
import { allPages } from '../lib/seo-catalog.mjs';
import { listingTypeFor, listingTypeLabel } from '../lib/listing-type.mjs';

const built = await esbuild.build({
  stdin: {
    contents: `export { AreaBoard } from ${JSON.stringify(path.join(process.cwd(), 'components/AreaBoard.tsx'))};`,
    resolveDir: process.cwd(),
    sourcefile: 'area-board-round14.tsx',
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
const outfile = path.join(process.cwd(), 'node_modules', '.cache', 'prime-area-board-round14.mjs');
await fs.mkdir(path.dirname(outfile), { recursive: true });
await fs.writeFile(outfile, built.outputFiles[0].text);
const { AreaBoard } = await import(pathToFileURL(outfile).href);

const NAMED = {
  '/grand-bend/': 'residential',
  '/grand-bend/residential/': 'residential',
  '/grand-bend/waterfront/': 'waterfront',
  '/bayfield/': 'residential',
  '/bayfield/residential/': 'residential',
  '/bayfield/waterfront/': 'waterfront',
  '/london/': 'residential',
  '/london/residential/': 'residential',
  '/london/commercial/': 'commercial',
  '/london/byron/': 'residential',
  '/goderich/': 'residential',
  '/goderich/waterfront/': 'waterfront',
  '/waterfront/': 'waterfront',
  '/exeter/': 'residential',
  '/exeter/residential/': 'residential',
  '/exeter/commercial/': 'commercial',
  '/huron-county/farms/': 'land',
  '/south-huron/farms/': 'land',
};

test('each area page defaults the type filter to that page', () => {
  assert.equal(listingTypeFor('/grand-bend/residential/', 'waterfront'), 'residential');
  assert.equal(listingTypeFor('/bayfield/residential/', 'waterfront'), 'residential');
  const pages = allPages().filter(page => page.pageTemplate === 'community_hub' || page.pageTemplate === 'community_asset' || page.path === '/waterfront/');
  assert.ok(pages.length > 10);
  for (const page of pages) {
    const type = listingTypeFor(page.path, page.assetClass === 'vacant-land' ? 'farms_land' : page.assetClass);
    if (NAMED[page.path]) assert.equal(type, NAMED[page.path], page.path);
    const html = renderToStaticMarkup(createElement(AreaBoard, {
      board: { type },
      initial: { available: true, capped: false, listings: [], hasCoordinates: false },
    }));
    assert.match(html, new RegExp('option value="' + type + '" selected'));
    assert.match(html, new RegExp('area-type-chip">' + listingTypeLabel(type)));
    assert.match(html, />Filters</);
    assert.equal(html.includes('area-search is-open'), false);
  }
});

test('phones collapse filters and the mobile bar is one even row', async () => {
  const css = await fs.readFile('app/claude.css', 'utf8');
  const mobile = css.lastIndexOf('@media (max-width: 768px)');
  const block = css.slice(mobile);
  assert.match(block, /\.area-filter-bar \{ display: flex/);
  assert.match(block, /\.area-search \{ display: none/);
  assert.match(block, /\.area-search\.is-open \{ display: grid/);
  assert.match(css, /\.area-search \{ display: grid; grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
  assert.match(block, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); height: 56px/);
  assert.match(block, /padding-bottom: 72px/);
  const bar = await fs.readFile('components/MobileActionBar.tsx', 'utf8');
  assert.match(bar, /Watch this area|\{primaryLabel\}/);
  assert.equal((bar.match(/<a\b/g) || []).length, 3);
  assert.equal(bar.includes('mobile-call'), false);
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  assert.match(pilot, /listingTypeFor\(sourcePage/);
  assert.match(pilot, /primaryLabel="Watch this area"/);
  const water = await fs.readFile('app/waterfront/page.tsx', 'utf8');
  assert.match(water, /type: 'waterfront'/);
});
