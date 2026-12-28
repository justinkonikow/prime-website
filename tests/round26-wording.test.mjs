import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { areaFaqs, farmFaqs, TYPE_OVERVIEW_NAMES } from '../lib/area-faqs.mjs';
import { publishedAreaPages } from '../lib/area-directory.mjs';
import { allPages } from '../lib/seo-catalog.mjs';

const TYPE_AS_PLACE = /\b(?:in|about|for) (?:Waterfront|Recreational|Farms|Commercial)\b/;

test('type overview FAQs never use the type name as a place', () => {
  assert.deepEqual(TYPE_OVERVIEW_NAMES, ['Waterfront', 'Recreational', 'Farms', 'Commercial']);
  for (const name of TYPE_OVERVIEW_NAMES) {
    const items = areaFaqs(name);
    assert.equal(items.length, 4);
    const text = items.map(item => item.q + ' ' + item.a).join('\n');
    assert.doesNotMatch(text, TYPE_AS_PLACE, name);
    assert.equal(items.some(item => /\d/.test(item.a)), false, name);
  }
  assert.equal(areaFaqs('Waterfront')[3].q, 'Who can I talk to about waterfront property?');
  assert.equal(areaFaqs('Recreational')[3].q, 'Who can I talk to about recreational property?');
  assert.equal(areaFaqs('Farms')[3].q, 'Who can I talk to about farms and land?');
  assert.equal(areaFaqs('Commercial')[3].q, 'Who can I talk to about commercial property?');
  assert.match(areaFaqs('Grand Bend').map(item => item.q).join(' '), /in Grand Bend/);
  assert.match(farmFaqs('Huron County').map(item => item.q).join(' '), /in Huron County/);
});

test('homepage step labels match the action under them', async () => {
  const home = await fs.readFile('app/page.tsx', 'utf8');
  assert.match(home, /\['01\. Search homes', 'Search homes\.'/);
  assert.match(home, /\['02\. Get new listings sent to you', 'Ask PRIME to watch a search\.'/);
  assert.match(home, /\['03\. Selling\? Find out what your home is worth'/);
  assert.match(home, /'\/listings\/'/);
  assert.match(home, /'\/buyers\/'/);
  assert.match(home, /'\/home-valuation\/'/);
  assert.doesNotMatch(home, /Search every listing/);
});

test('phone bar uses plain-case Listings and Team', async () => {
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  assert.match(chrome, /\['\/listings', 'Listings'/);
  assert.match(chrome, /\['\/our-team', 'Team'/);
  assert.doesNotMatch(chrome, /'MLS'|'Agents'/);
  assert.match(chrome, /nav-menu-label">Browse</);
  assert.match(css, /\.proto-mobile-bar a \{[^}]*text-transform:\s*none/);
});

test('listings page hides the internal brokerage sentence and still filters those rows', async () => {
  const page = await fs.readFile('app/listings/page.tsx', 'utf8');
  const feed = await fs.readFile('lib/active-listings.mjs', 'utf8');
  assert.doesNotMatch(page, /Rows without a listing brokerage are hidden/);
  assert.match(feed, /row\.ListOfficeName\.trim\(\)/);
});

test('communities start list includes every published area page', async () => {
  const page = await fs.readFile('app/communities/page.tsx', 'utf8');
  const published = publishedAreaPages();
  const paths = new Set(published.map(area => area.path));
  const expected = allPages().filter(area => area.priority !== 'HOLD' && (
    area.pageTemplate === 'community_hub' ||
    area.pageTemplate === 'community_asset' ||
    area.pageType === 'Neighbourhood'
  ));
  for (const area of expected) assert.equal(paths.has(area.path), true, area.path);
  for (const path of ['/residential/', '/waterfront/', '/recreational/', '/commercial/', '/london/byron/', '/exeter/', '/sarnia/residential/']) {
    assert.equal(paths.has(path), true, path);
  }
  for (const path of ['/farms/', '/huron-county/farms/', '/south-huron/farms/']) {
    assert.equal(paths.has(path), false, path);
  }
  assert.ok(published.length > 6);
  const markets = await fs.readFile('lib/community-markets.mjs', 'utf8');
  assert.match(page, /Major markets/);
  assert.match(page, /Explore by Asset Class/);
  for (const path of ['/london/', '/grand-bend/', '/huron-county/', '/exeter/', '/sarnia/', '/chatham-kent/', '/london/byron/', '/goderich/waterfront/', '/waterfront/', '/luxury/', '/estates/']) {
    assert.match(markets, new RegExp(path.replaceAll('/', '\\/')));
  }
});

test('estimate copy says automated, not robot', async () => {
  const valuation = await fs.readFile('app/home-valuation/page.tsx', 'utf8');
  assert.match(valuation, /Every valuation is reviewed by a local PRIME specialist/);
  assert.doesNotMatch(valuation, /Not an automated estimate/);
  const files = ['lib/visitor-mail.mjs', 'lib/leads.mjs', 'lib/seller-copy.mjs', 'lib/portal-intake.mjs'];
  async function walk(dir) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (/\.(tsx|jsx|mjs|md)$/.test(entry.name)) files.push(full);
    }
  }
  await walk('app');
  await walk('components');
  for (const file of files) {
    const source = await fs.readFile(file, 'utf8');
    assert.doesNotMatch(source, /No robot|robot estimate/i, file);
  }
});
