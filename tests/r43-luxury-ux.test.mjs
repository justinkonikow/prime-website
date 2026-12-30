import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import esbuild from 'esbuild';
import { areaHero } from '../lib/area-heroes.mjs';

const built = await esbuild.build({
  stdin: {
    contents: `
      export { ListingCard, listingSpecs } from ${JSON.stringify(path.join(process.cwd(), 'components/ListingCard.tsx'))};
      export { ValuationForm } from ${JSON.stringify(path.join(process.cwd(), 'components/ValuationForm.tsx'))};
    `,
    resolveDir: process.cwd(),
    sourcefile: 'r43-luxury-ux.tsx',
    loader: 'tsx',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-dom'],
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
const outfile = path.join(process.cwd(), 'node_modules', '.cache', 'prime-r43-luxury-ux.mjs');
await fs.mkdir(path.dirname(outfile), { recursive: true });
await fs.writeFile(outfile, built.outputFiles[0].text);
const views = await import(pathToFileURL(outfile).href + '?t=' + Date.now());

const CARD = {
  id: 'SYNTH-CARD-1',
  listingId: 'X13769148',
  address: '18 Synthetic Crescent',
  city: 'Synthetic City',
  listPrice: 500000,
  beds: 3,
  baths: 2,
  propertyType: 'Residential',
  propertySubType: 'Detached',
  transactionType: 'For Sale',
  listOfficeName: 'Synthetic Brokerage',
  photo: '/images/areas/area-byron.jpg',
};

test('listing card renders a photo, price, specs, address, and brokerage', () => {
  const html = renderToStaticMarkup(createElement(views.ListingCard, {
    listing: CARD,
    href: '/synthetic-listing/',
    eager: true,
  }));
  assert.match(html, /data-listing-card="true"/);
  assert.match(html, /src="\/images\/areas\/area-byron\.jpg"/);
  assert.match(html, /\$500,000/);
  assert.match(html, /3 Beds · 2 Baths · Detached/);
  assert.match(html, /18 Synthetic Crescent/);
  assert.match(html, /Synthetic City/);
  assert.match(html, /X13769148, Synthetic Brokerage/);
  assert.doesNotMatch(html, /Listing brokerage:/);
  assert.match(html, /loading="eager"/);
  assert.equal(views.listingSpecs({ beds: 1, baths: null, propertyType: 'Residential', propertySubType: '', transactionType: 'For Sale' }), '1 Bed · Residential');
  assert.doesNotMatch(html, /\u2014/);
});

test('valuation form leads with the street address and hides rural fields', () => {
  const html = renderToStaticMarkup(createElement(views.ValuationForm, { intro: false }));
  const addressAt = html.indexOf('Property address');
  const lotAt = html.indexOf('>Lot<');
  const concessionAt = html.indexOf('>Concession<');
  assert.ok(addressAt > 0);
  assert.equal(lotAt, -1);
  assert.equal(concessionAt, -1);
  assert.match(html, /placeholder="Street address, town or city"/);
  assert.doesNotMatch(html, /123 Main Street, London, ON/);
  assert.match(html, /Rural lot without a street address\?/);
  const firstInput = html.indexOf('<input');
  assert.ok(firstInput > addressAt - 80);
  assert.match(html.slice(firstInput, firstInput + 240), /name="address"/);
  assert.doesNotMatch(html, /\u2014/);
});

test('homepage popular areas use unique verified photos', async () => {
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const assetBlock = home.slice(home.indexOf('const assetClasses'), home.indexOf('export default function HomePage'));
  const areaBlock = home.slice(home.indexOf('Popular areas'), home.indexOf('hc-pulse'));
  const assetImages = [...assetBlock.matchAll(/\/images\/[^']+/g)].map(match => match[0]);
  const areaImages = [...areaBlock.matchAll(/\/images\/[^"]+/g)].map(match => match[0]);
  assert.deepEqual(areaImages, [
    '/images/areas/area-london.jpg',
    '/images/areas/area-port-stanley.jpg',
    '/images/areas/area-grand-bend.jpg',
  ]);
  assert.doesNotMatch(areaBlock, /Waterfront|area-byron|area-waterfront/);
  for (const src of areaImages) {
    assert.equal(assetImages.includes(src), false, src);
    await fs.access('public' + src);
  }
  assert.doesNotMatch(home, /Each search displays up to 100 listings/);
  assert.doesNotMatch(home, /\u2014/);
});

test('website phone config defaults to the office number and builds a tel link', async () => {
  const source = await fs.readFile('lib/site-config.ts', 'utf8');
  assert.match(source, /NEXT_PUBLIC_WEBSITE_PHONE/);
  assert.match(source, /519-473-9992/);
  assert.match(source, /\+15194739992|\+1' \+ digits/);
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const header = await fs.readFile('components/SiteHeader.tsx', 'utf8');
  const bar = await fs.readFile('components/MobileActionBar.tsx', 'utf8');
  const valuation = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  const sellers = await fs.readFile('app/sellers/page.tsx', 'utf8');
  for (const file of [chrome, header, bar, valuation, sellers]) {
    assert.match(file, /site-config/);
    assert.doesNotMatch(file, /tel:\+15194739992/);
  }
  assert.equal(areaHero('port-stanley', 'commercial').src, '/images/homepage/asset-commercial.jpg');
  assert.equal(areaHero('long-point', 'farm').src, '/images/homepage/asset-farms.jpg');
});
