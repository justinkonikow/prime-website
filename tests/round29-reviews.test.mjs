import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import esbuild from 'esbuild';
import { GOOGLE_QUOTES, quotesFor } from '../lib/review-quotes.mjs';
import { commercialAwardProof } from '../lib/seller-copy.mjs';
import { proofItems, reviewsFallback } from '../lib/google-place.mjs';

function decode(html) {
  return html
    .replace(/&#x27;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
}

const built = await esbuild.build({
  stdin: {
    contents: `export { GoogleReviewQuotes } from ${JSON.stringify(path.join(process.cwd(), 'components/GoogleReviewQuotes.tsx'))};`,
    resolveDir: process.cwd(),
    sourcefile: 'round29-quotes.tsx',
    loader: 'tsx',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-dom'],
});
const outfile = path.join(process.cwd(), 'node_modules', '.cache', 'prime-round29-quotes.mjs');
await fs.mkdir(path.dirname(outfile), { recursive: true });
await fs.writeFile(outfile, built.outputFiles[0].text);
const views = await import(pathToFileURL(outfile).href);

function markup(slot) {
  return decode(renderToStaticMarkup(createElement(views.GoogleReviewQuotes, { quotes: quotesFor(slot) })));
}

test('the five Google quotes render exactly and the award has no year', async () => {
  assert.equal(GOOGLE_QUOTES.length, 5);
  const home = markup('home');
  for (const quote of GOOGLE_QUOTES) {
    assert.equal(home.includes(quote.text), true, quote.id);
    assert.equal(home.includes(quote.name), true, quote.id);
    assert.equal(home.includes(quote.when), true, quote.id);
    assert.equal(home.includes('5 out of 5 stars'), true, quote.id);
    assert.equal(home.includes('Posted on Google'), true, quote.id);
  }
  assert.ok(home.indexOf(GOOGLE_QUOTES[0].text) < home.indexOf(GOOGLE_QUOTES[1].text));
  assert.ok(home.indexOf(GOOGLE_QUOTES[1].text) < home.indexOf(GOOGLE_QUOTES[2].text));
  const sellers = markup('sellers');
  assert.equal(sellers.includes(GOOGLE_QUOTES[1].text), true);
  assert.equal(sellers.includes(GOOGLE_QUOTES[4].text), true);
  assert.equal(sellers.includes(GOOGLE_QUOTES[0].text), false);
  assert.equal(sellers.includes(GOOGLE_QUOTES[2].text), false);
  assert.equal(sellers.includes(GOOGLE_QUOTES[3].text), false);
  const commercial = markup('commercial');
  assert.equal(commercial.includes(GOOGLE_QUOTES[3].text), true);
  assert.equal(commercial.includes(GOOGLE_QUOTES[0].text), false);
  const about = markup('about');
  assert.equal(about.includes(GOOGLE_QUOTES[2].text), true);
  assert.equal(about.includes(GOOGLE_QUOTES[0].text), false);
  const award = 'Consumer Choice Award: Commercial Brokerage of the Year';
  assert.equal(commercialAwardProof({}), award);
  assert.equal(commercialAwardProof({ COMMERCIAL_AWARD_YEAR: '2024' }), award + ' 2024');
  assert.equal(proofItems(reviewsFallback(), {}).includes('The PRIME platform since 2015'), true);
  assert.equal(proofItems(reviewsFallback(), {}).includes(award), false);
  assert.equal(proofItems(reviewsFallback(), {}).some(item => /Consumer Choice Award:.*\d/.test(item)), false);
  const proof = await fs.readFile('components/ProofBar.tsx', 'utf8');
  const sellersPage = await fs.readFile('app/sellers/page.tsx', 'utf8');
  const commercialPage = await fs.readFile('app/commercial/page.tsx', 'utf8');
  const aboutPage = await fs.readFile('app/about/page.tsx', 'utf8');
  const investing = await fs.readFile('app/investing/page.tsx', 'utf8');
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  assert.match(proof, /quotesFor\('home'\)/);
  assert.match(sellersPage, /reviewSlot="sellers"/);
  assert.match(commercialPage, /reviewSlot="commercial"/);
  assert.match(aboutPage, /quotesFor\('about'\)/);
  assert.match(aboutPage, /commercialAwardProof\(\)/);
  assert.match(investing, /quotesFor\('commercial'\)/);
  assert.match(pilot, /assetClass === 'commercial' \? quotesFor\('commercial'\)/);
});
