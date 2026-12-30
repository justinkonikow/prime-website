import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

test('Wave 10 brand templates keep buyer and seller outcomes without office address on forms', async () => {
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const sellers = await fs.readFile('app/sellers/page.tsx', 'utf8');
  const buyers = await fs.readFile('app/buyers/page.tsx', 'utf8');
  const communities = await fs.readFile('app/communities/page.tsx', 'utf8');
  const about = await fs.readFile('app/about/page.tsx', 'utf8');
  const endorsements = await fs.readFile('components/EndorsementsShowcase.tsx', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');

  assert.match(home, /Think real estate\. Think PRIME\./);
  assert.match(home, /See all communities/);
  assert.match(home, /HomeSearch/);
  assert.match(endorsements, /protect equity, compete for the right home/);
  assert.doesNotMatch(endorsements, /Justin is|praise Justin|best agent/i);
  assert.match(sellers, /Find out what your home is worth/);
  assert.match(sellers, /ValuationForm/);
  assert.equal(sellers.includes('Villagewalk'), false);
  assert.match(buyers, /Find your next home across Southwestern Ontario\./);
  assert.match(buyers, /Off-market watch/);
  assert.match(buyers, /Book a buyer consultation/);
  assert.match(communities, /London and Middlesex, Elgin, Oxford, Perth, Sarnia, South Huron, and Lambton Shores/);
  assert.match(communities, /Explore by Asset Class/);
  assert.match(about, /Partner Referral Network/);
  assert.match(about, /What clients get/);
  assert.equal(about.includes('Villagewalk'), false);
  assert.match(preflight, /assertWave10/);
  assert.match(preflight, /sellers process step title is white on a light card/);
  assert.match(preflight, /communities first market name is below the fold/);
  const valuation = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  assert.match(valuation, /2\. Where to send it/);
  assert.equal(valuation.includes('Villagewalk'), false);
  for (const source of [home, sellers, buyers, communities, about, endorsements]) {
    assert.doesNotMatch(source, /\u2014|\u2013/);
  }
});
