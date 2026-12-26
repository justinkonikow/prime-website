import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const TWO_TOWNS = /London and Grand Bend|Grand Bend and London/i;

function onlyTwoTowns(text) {
  const namesBend = /Grand Bend/i.test(text);
  const namesLondon = /\bLondon\b/i.test(text);
  const namesWider = /Southwestern Ontario|Middlesex|Huron|Lambton|Oxford|Elgin|Perth|Chatham|platform|worldwide/i.test(text);
  return TWO_TOWNS.test(text) || ((namesLondon || namesBend) && !namesWider);
}

test('home H1, title and meta do not name only London and Grand Bend', async () => {
  const page = await fs.readFile('app/page.tsx', 'utf8');
  const seo = await fs.readFile('components/seo.ts', 'utf8');
  const h1 = page.match(/<h1>([^<]+)<\/h1>/)[1];
  const title = page.match(/pageMeta\(\s*'([^']+)'/)[1];
  const description = page.match(/pageMeta\(\s*'[^']+',\s*'([^']+)'/)[1];
  assert.equal(h1, 'Think real estate. Think PRIME.');
  assert.equal(title, 'PRIME Real Estate | More than a brokerage, a real estate platform');
  assert.equal(description, 'Buy, sell or invest anywhere in Southwestern Ontario and beyond with PRIME, the real estate platform with asset class specialists, local experts and partners worldwide.');
  for (const text of [h1, title, description]) {
    assert.equal(onlyTwoTowns(text), false, text);
    assert.equal(TWO_TOWNS.test(text), false, text);
    assert.doesNotMatch(text, /Grand Bend/);
  }
  assert.match(seo, /openGraph:\s*\{[^}]*title,/s);
  assert.match(seo, /openGraph:\s*\{[^}]*description,/s);
  const listings = await fs.readFile('app/listings/page.tsx', 'utf8');
  const heading = listings.match(/<h1>([^<]+)<\/h1>/)[1];
  assert.match(heading, /Southwestern Ontario/);
  assert.equal(onlyTwoTowns(heading), false);
});
