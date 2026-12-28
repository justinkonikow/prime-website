import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { sitemapEntries, sitemapIds } from '../lib/seo-catalog.mjs';
import { allSubmarkets } from '../lib/submarkets.mjs';

const CORE = [
  '/london/',
  '/london/byron/',
  '/lambton-shores/',
  '/grand-bend/',
  '/huron-county/',
  '/bayfield/',
  '/goderich/waterfront/',
  '/long-point/',
  '/long-point/living-in-long-point/',
  '/long-point/bb-ranch-estates/',
];

test('every subarea page and find an agent are listed in the sitemaps', () => {
  const listed = new Set();
  for (const id of sitemapIds()) {
    for (const path of sitemapEntries(id)) listed.add(path);
  }
  for (const path of CORE) assert.equal(listed.has(path), true, path);
  for (const place of allSubmarkets()) assert.equal(listed.has(place.href), true, place.href);
  assert.equal(allSubmarkets().filter(place => listed.has(place.href)).length, 114);
  assert.equal(listed.has('/find-an-agent/'), false);
});

test('Long Point guide pages emit breadcrumbs and subarea forms use the specialist label', async () => {
  const landing = await fs.readFile('components/LeadLanding.tsx', 'utf8');
  const submarket = await fs.readFile('components/SubmarketPage.tsx', 'utf8');
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  assert.match(landing, /BreadcrumbList|breadcrumbJsonLd/);
  assert.match(landing, /\/long-point\/bb-ranch-estates\//);
  assert.match(landing, /\/long-point\/living-in-long-point\//);
  assert.match(landing, /Connect with a local specialist/);
  assert.match(submarket, /submitLabel="Connect with a local specialist"/);
  assert.match(pilot, /Connect with a local specialist/);
  assert.doesNotMatch(landing + submarket + pilot, /\u2014|\u2013/);
});
