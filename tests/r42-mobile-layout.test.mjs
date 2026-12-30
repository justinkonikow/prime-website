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
    contents: `
      export { ListingGallery } from ${JSON.stringify(path.join(process.cwd(), 'components/ListingGallery.tsx'))};
      export { ListingFacts } from ${JSON.stringify(path.join(process.cwd(), 'components/ListingFacts.tsx'))};
    `,
    resolveDir: process.cwd(),
    sourcefile: 'r42-mobile-layout.tsx',
    loader: 'tsx',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-dom'],
});
const outfile = path.join(process.cwd(), 'node_modules', '.cache', 'prime-r42-mobile-layout.mjs');
await fs.mkdir(path.dirname(outfile), { recursive: true });
await fs.writeFile(outfile, built.outputFiles[0].text);
const views = await import(pathToFileURL(outfile).href + '?t=' + Date.now());

const PHOTOS = [
  'https://example.invalid/synth-photo-1.jpg',
  'https://example.invalid/synth-photo-2.jpg',
  'https://example.invalid/synth-photo-3.jpg',
  'https://example.invalid/synth-photo-4.jpg',
  'https://example.invalid/synth-photo-5.jpg',
  'https://example.invalid/synth-photo-6.jpg',
];

test('gallery controls use accessible chevron buttons and distinct thumbnail sources', () => {
  const html = renderToStaticMarkup(createElement(views.ListingGallery, { photos: PHOTOS }));
  assert.match(html, /aria-label="Previous photo"/);
  assert.match(html, /aria-label="Next photo"/);
  assert.match(html, /title="Previous"/);
  assert.match(html, /title="Next"/);
  assert.match(html, /<svg /);
  assert.doesNotMatch(html, />Previous</);
  assert.doesNotMatch(html, />Next</);
  assert.match(html, /1 \/ 6/);
  for (const src of PHOTOS) {
    assert.match(html, new RegExp(src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  const thumbSrcs = [...html.matchAll(/listing-thumb[\s\S]*?<img src="([^"]+)"/g)].map(match => match[1]);
  assert.equal(thumbSrcs.length, PHOTOS.length);
  assert.deepEqual(thumbSrcs, PHOTOS);
  assert.equal(new Set(thumbSrcs).size, PHOTOS.length);
  assert.doesNotMatch(html, /\u2014/);
});

test('listing detail keeps the gallery above the mortgage estimate', async () => {
  const detail = await fs.readFile('components/ListingDetailView.tsx', 'utf8');
  const galleryAt = detail.indexOf('<ListingGallery');
  const factsAt = detail.indexOf('part="details"');
  const mortgageAt = detail.indexOf('<MortgageEstimate');
  const soldAt = detail.indexOf('<SoldPrompt');
  const similarAt = detail.indexOf('Similar Homes');
  assert.ok(galleryAt > 0);
  assert.ok(factsAt > galleryAt);
  assert.ok(mortgageAt > factsAt);
  assert.ok(soldAt > mortgageAt);
  assert.ok(similarAt > soldAt);
  assert.match(detail, /ListingActions/);
  assert.doesNotMatch(detail, /\u2014/);
});

test('mobile header uses a short sign-in label and gallery CSS keeps thumbnail size', async () => {
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  const galleryCss = await fs.readFile('src/responsive.css', 'utf8');
  assert.match(chrome, /nav-account-short/);
  assert.match(chrome, /nav-menu-account/);
  assert.match(css, /\.listing-gallery \{ display: grid; grid-template-columns: 1fr;/);
  assert.match(chrome, /Sign in/);
  assert.match(chrome, /Log in \/ Create account/);
  assert.match(css, /\.nav-account-short \{ display: inline; \}/);
  assert.match(css, /white-space: nowrap/);
  assert.match(galleryCss, /\.listing-thumbs img \{ width: 100%; height: 100%; object-fit: cover;/);
  assert.match(galleryCss, /width: 80px; height: 56px/);
  assert.match(galleryCss, /\.listing-nav \{[^}]*width: 44px; height: 44px/);
  const gallerySource = await fs.readFile('components/ListingGallery.tsx', 'utf8');
  assert.match(gallerySource, /thumbStripRef/);
  assert.match(gallerySource, /strip\.scrollTo/);
  assert.doesNotMatch(gallerySource, /scrollIntoView/);
  const header = renderToStaticMarkup(createElement(views.ListingFacts, {
    part: 'header',
    listing: {
      id: 'SYNTH-R42',
      listingId: 'SYNTH-1001',
      address: '18 Synthetic Crescent',
      listPrice: 500000,
      listOfficeName: 'Synthetic Brokerage',
      city: 'Synthetic City',
      beds: 3,
      baths: 2,
      propertyType: 'Residential',
      listAgentName: null,
    },
  }));
  assert.match(header, /18 Synthetic Crescent/);
  assert.match(header, /MLS# SYNTH-1001/);
  assert.doesNotMatch(header, /Listing brokerage:/);
  assert.doesNotMatch(header + chrome, /\u2014/);
});
