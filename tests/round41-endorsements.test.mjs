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
    contents: `export { EndorsementsShowcase } from ${JSON.stringify(path.join(process.cwd(), 'components/EndorsementsShowcase.tsx'))};`,
    resolveDir: process.cwd(),
    sourcefile: 'round41-endorsements.tsx',
    loader: 'tsx',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-dom'],
});
const outfile = path.join(process.cwd(), 'node_modules', '.cache', 'prime-round41-endorsements.mjs');
await fs.mkdir(path.dirname(outfile), { recursive: true });
await fs.writeFile(outfile, built.outputFiles[0].text);
const views = await import(pathToFileURL(outfile).href);

test('endorsement showcase renders both cards, local media, and click-to-play embeds', async () => {
  const html = renderToStaticMarkup(createElement(views.EndorsementsShowcase));
  assert.match(html, /McGillivray Trusted Agent/);
  assert.match(html, /Ryan Serhant Ambassador/);
  assert.doesNotMatch(html, /Sell It Like Serhant Ambassador/);
  assert.doesNotMatch(html, /endorsement-label/);
  assert.match(html, /\/shared\/assets\/credibility\/justin-scott-mcgillivray\.jpg/);
  assert.match(html, /\/shared\/assets\/credibility\/justin-ryan-serhant\.jpg/);
  assert.match(html, /\/shared\/assets\/credibility\/mcgillivray-trusted\.png/);
  assert.match(html, /\/shared\/assets\/credibility\/sell-it\.svg/);
  assert.match(html, /Play Video/);
  assert.match(html, /https:\/\/www\.youtube-nocookie\.com\/embed\/b38hvuAISrA\?autoplay=1&amp;rel=0/);
  assert.match(html, /https:\/\/www\.youtube-nocookie\.com\/embed\/TL704OTqEhM\?autoplay=1&amp;rel=0/);
  assert.match(html, /View official Trusted Agent profile/);
  assert.match(html, /https:\/\/scottmcgillivray\.com\/trusted\/agent\/justin-konikow-shannon-grogan\//);
  assert.match(html, /National industry vetting matters for buyers and sellers in Ontario/);
  assert.doesNotMatch(html, /<iframe/);
  assert.doesNotMatch(html, /\u2014|\u2013/);
  assert.match(html, /For buyers and sellers, McGillivray Trusted status means working with a vetted Ontario brokerage/);
  assert.match(html, /Backed by Ryan Serhant/);
  assert.doesNotMatch(html, /Mentored by Ryan Serhant since 2018/);

  for (const file of [
    'justin-scott-mcgillivray.jpg',
    'justin-ryan-serhant.jpg',
    'mcgillivray-trusted.png',
    'sell-it.svg',
  ]) {
    const stat = await fs.stat('public/shared/assets/credibility/' + file);
    assert.ok(stat.size > 500, file);
  }

  const home = await fs.readFile('app/page.tsx', 'utf8');
  const accr = await fs.readFile('app/accreditations/page.tsx', 'utf8');
  const about = await fs.readFile('app/about/page.tsx', 'utf8');
  const sellers = await fs.readFile('app/sellers/page.tsx', 'utf8');
  const source = await fs.readFile('components/EndorsementsShowcase.tsx', 'utf8');
  assert.match(home, /EndorsementsShowcase/);
  assert.match(accr, /EndorsementsShowcase/);
  assert.match(about, /EndorsementsShowcase/);
  assert.match(sellers, /EndorsementsShowcase/);
  assert.match(source, /youtube-nocookie\.com\/embed\/b38hvuAISrA/);
  assert.match(source, /youtube-nocookie\.com\/embed\/TL704OTqEhM/);
  assert.doesNotMatch(home + accr + about + sellers + source, /\u2014|\u2013/);
  assert.doesNotMatch(source, /justinkonikow\.com\/assets/);
});
