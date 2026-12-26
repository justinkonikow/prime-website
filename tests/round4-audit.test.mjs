import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { AGENTS, TEAM_STRIP, teamStripAgents } from '../lib/roster.mjs';
import { TITLES } from '../lib/page-titles.mjs';
import { allPages, pageJsonLd } from '../lib/seo-catalog.mjs';
import { communityTypeLinks } from '../lib/community-links.mjs';
import { organizationJsonLd, areaServedEntries, breadcrumbJsonLd } from '../lib/structured-data.mjs';
import { analyticsEnabled } from '../lib/seo-catalog.mjs';
import { leadMeasurement, interactionMeasurement, recordInteraction } from '../lib/lead-events.mjs';

test('team strip names the person and the role, with Justin and Shannon first', () => {
  const source = teamStripAgents();
  assert.equal(source[0].slug, 'justin-konikow');
  assert.equal(TEAM_STRIP[0], 'justin-konikow');
  assert.notEqual(TEAM_STRIP[1], 'alex-bejenaru');
  assert.ok(source.length >= 4 && source.length <= 6);
  const strip = source.map(agent => agent.slug).join(',');
  const alpha = [...source].sort((a, b) => a.name.localeCompare(b.name)).map(agent => agent.slug).join(',');
  assert.notEqual(strip, alpha);
  for (const agent of source) {
    assert.equal(AGENTS.find(row => row.slug === agent.slug).title, agent.title);
    assert.match(agent.name + ', ' + agent.title, new RegExp(agent.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(source[0].title, /Co-founders, PRIME Real Estate/);
});

test('area and asset titles use one descriptive pattern', () => {
  assert.equal(TITLES.exeter, 'Exeter Homes for Sale | PRIME Real Estate');
  assert.equal(TITLES.byron, 'Byron Homes for Sale | PRIME Real Estate');
  assert.equal(TITLES.huronFarms, 'Huron County Farms for Sale | PRIME Real Estate');
  assert.equal(TITLES.lakeHuron, 'Lake Huron Waterfront: Grand Bend to Bayfield | PRIME Real Estate');
  for (const title of Object.values(TITLES)) assert.match(title, /\| PRIME Real Estate$/);
  const pages = allPages().filter(page => page.pageTemplate === 'community_hub' || page.pageTemplate === 'community_asset' || page.pageTemplate === 'asset_hub');
  for (const page of pages) {
    assert.equal(page.title.length <= 60, true, page.path + ' ' + page.title.length);
    assert.equal(page.title.includes('..'), false, page.path);
  }
  const exeter = allPages().find(page => page.path === '/exeter/');
  const london = allPages().find(page => page.path === '/london/');
  assert.equal(exeter.title, TITLES.exeter);
  assert.equal(london.title, 'London Homes for Sale and Commercial Property');
});

test('every community page can browse property types as labelled links', () => {
  const pages = allPages();
  const areas = pages.filter(page => page.pageTemplate === 'community_hub' || page.pageTemplate === 'community_asset');
  assert.ok(areas.length >= 60);
  for (const page of areas) {
    const links = communityTypeLinks(page, pages);
    for (const link of links) {
      assert.match(link.href, /^\//);
      assert.ok(link.href.startsWith('/' + page.community + '/'), page.path + ' ' + link.href);
      assert.ok(link.label.length > 2, page.path);
    }
  }
});

test('structured data is the brokerage and breadcrumbs, without ratings', () => {
  const organization = organizationJsonLd();
  assert.equal(organization.name, 'PRIME Real Estate Brokerage');
  assert.equal(organization.telephone, '+1-519-473-9992');
  assert.equal(organization.email, 'info@primebrokerage.ca');
  assert.ok(organization['@type'].includes('RealEstateAgent'));
  const served = areaServedEntries().map(entry => entry.name);
  assert.deepEqual(served, ['Middlesex', 'Huron', 'Lambton', 'Oxford', 'Elgin', 'Perth', 'Chatham-Kent']);
  const encoded = JSON.stringify(organization);
  assert.equal(encoded.includes('aggregateRating'), false);
  assert.equal(encoded.includes('Review'), false);
  const exeter = pageJsonLd(allPages().find(page => page.path === '/exeter/'));
  assert.ok(exeter['@graph'].some(node => node['@type'] === 'BreadcrumbList'));
  const crumb = breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Byron', path: '/areas/byron/' }], '/areas/byron/');
  assert.equal(crumb['@type'], 'BreadcrumbList');
  assert.equal(crumb.itemListElement.length, 2);
});

test('lead events record watch, valuation, calls, specialist forms, and sales requests', async () => {
  assert.equal(leadMeasurement({ kind: 'alert', city: 'Byron', sourcePage: '/areas/byron/', assetClass: 'residential' }).type, 'watch_request');
  assert.equal(leadMeasurement({ kind: 'walkthrough', city: 'London', sourcePage: '/home-valuation/', assetClass: 'seller' }).type, 'valuation_finish');
  assert.equal(leadMeasurement({ kind: 'info', subject: 'Ask the PRIME team', city: 'Byron', sourcePage: '/areas/byron/' }).type, 'specialist_form');
  assert.equal(leadMeasurement({ kind: 'info', subject: 'Ask for recent Exeter sales', message: 'Please share recent Exeter sales.', city: 'Exeter', sourcePage: '/exeter/' }).type, 'ask_for_sales');
  const start = interactionMeasurement({ type: 'valuation_start', sourcePage: '/home-valuation/', area: 'Byron', assetClass: 'residential', address: '1 Secret Street', email: 'secret@example.invalid' });
  assert.equal(start.type, 'valuation_start');
  assert.equal(JSON.stringify(start).includes('Secret'), false);
  assert.equal(JSON.stringify(start).includes('secret@'), false);
  const tap = interactionMeasurement({ type: 'call_tap', sourcePage: '/areas/byron/' });
  assert.equal(tap.type, 'call_tap');
  assert.equal(analyticsEnabled({}), false);
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-measure-'));
  try {
    await recordInteraction({ type: 'call_tap', sourcePage: '/areas/byron/' }, directory);
    await recordInteraction({ type: 'valuation_start', sourcePage: '/home-valuation/', area: 'Byron', assetClass: 'seller' }, directory);
    const log = await fs.readFile(path.join(directory, 'lead-events.jsonl'), 'utf8');
    assert.match(log, /call_tap/);
    assert.match(log, /valuation_start/);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('homepage, valuation, and Byron pages carry the round 4 visitor changes', async () => {
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const search = await fs.readFile('components/HomeSearch.tsx', 'utf8');
  const valuation = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  const byron = await fs.readFile('components/pilots/byron.tsx', 'utf8');
  const strip = await fs.readFile('components/TeamStrip.tsx', 'utf8');
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  assert.equal((home.match(/Property search/g) || []).length, 1);
  assert.match(home, /Popular areas/);
  assert.match(home, /More areas across Middlesex, Huron, Lambton, Oxford, Elgin, Perth and Chatham-Kent/);
  assert.match(home, /Waterfront/);
  assert.match(home, /Grand Bend/);
  assert.match(home, /asset-luxury\.jpg/);
  assert.match(search, /What&apos;s my home worth\?/);
  assert.doesNotMatch(search, /Or call Call/);
  assert.doesNotMatch(search, /tel:\+15194739992/);
  assert.match(valuation, /role="combobox"/);
  assert.match(valuation, /Rural lot without a street address/);
  assert.match(valuation, /\{VALUE_RANGE_PROMISE\}/);
  assert.match(await fs.readFile('lib/seller-copy.mjs', 'utf8'), /A PRIME local specialist is reviewing your home now and will reach out shortly with your value range/);
  assert.match(valuation, /WEBSITE_PHONE_DISPLAY/);
  assert.match(valuation, /preview === 'thanks'/);
  assert.match(byron, /DeferredListings/);
  assert.doesNotMatch(byron, /activeAreaSnapshot|force-dynamic/);
  assert.match(strip, /agent\.name \+ ', ' \+ agent\.title/);
  assert.match(pilot, /type-chips/);
  assert.match(pilot, /Browse by property type/);
});
