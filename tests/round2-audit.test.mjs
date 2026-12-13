import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { featuredMix } from '../lib/featured-listings.mjs';
import { cityCountRequestUrl } from '../lib/active-listings.mjs';

async function filesUnder(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const found = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await filesUnder(full));
    else if (/\.(tsx|mjs|css)$/.test(entry.name)) found.push(full);
  }
  return found;
}

test('featured cards stay inside the PRIME area and residential mix', () => {
  const mix = featuredMix([
    { city: 'London', propertyType: 'Residential Freehold' },
    { city: 'Toronto', propertyType: 'Residential Freehold' },
    { city: 'Lambton Shores', propertyType: 'Residential Condo & Other' },
    { city: 'London', propertyType: 'Commercial' },
    { city: 'Bluewater', propertyType: '' },
  ]);
  assert.equal(mix.considered, 5);
  assert.equal(mix.inArea, 3);
  assert.equal(mix.outsideArea, 1);
  assert.equal(mix.outsideAsset, 1);
  assert.equal(mix.shown, 3);
  assert.equal(JSON.stringify(mix).includes('Toronto'), false);
});

test('shore counts use the municipalities and stay aggregate', () => {
  const url = cityCountRequestUrl('Lambton Shores');
  assert.match(url, /City%20eq%20'Lambton%20Shores'/);
  assert.match(url, /\$count=true/);
  assert.match(url, /\$top=1/);
  assert.equal(url.includes('%24'), false);
  assert.doesNotMatch(url, /Sold|UnparsedAddress|ListPrice/);
});

test('the mobile layout wins over the desktop two-column rule', async () => {
  const css = await fs.readFile('app/claude.css', 'utf8');
  const desktop = css.indexOf('.pilot-columns { display: grid; grid-template-columns: 1fr 1fr');
  const mobile = css.lastIndexOf('.pilot-columns, .alert-optional, .pilot-listings');
  assert.ok(desktop > 0);
  assert.ok(mobile > desktop);
  assert.match(css.slice(mobile, mobile + 700), /grid-template-columns: 1fr/);
  assert.match(css.slice(mobile, mobile + 700), /page-mobile-actions \{ display: grid/);
});

test('visitor pages do not keep the audit phrases', async () => {
  const paths = [...await filesUnder('app'), ...await filesUnder('components')];
  const banned = /Draft for Justin|recovered public roster|community hub page|connected feed|displayable active|approved feed is connected|SEARCH TEMPORARILY UNAVAILABLE|TODO: approved page copy|Amanda Pittao/i;
  for (const file of paths) {
    const source = await fs.readFile(file, 'utf8');
    assert.equal(banned.test(source), false, file);
  }
});
