import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { buildSeoData, parseCsv, OMITTED_PATHS } from '../scripts/build-seo-data.mjs';
import pages from '../lib/seo-pages.json' with { type: 'json' };
import {
  pageByPath, publiclyIndexable, hostRedirectTarget, rootFallbacks, GA_ID, analyticsEnabled,
  lookupRedirect, listingAreaFallback, sitemapEntries,
} from '../lib/seo-catalog.mjs';
import { renderDocument } from '../lib/seo-render.mjs';

test('the page catalog is generated from the approved page table', () => {
  const fresh = buildSeoData();
  const counts = { P1: 0, P2: 0, P3: 0 };
  for (const page of fresh.pages) {
    if ('ABCDE'.includes(page.group) && page.priority !== 'HOLD') counts[page.priority] += 1;
  }
  assert.deepEqual(counts, { P1: 25, P2: 36, P3: 22 });
  assert.deepEqual(fresh.fallbacks, []);
  assert.deepEqual(rootFallbacks(), []);
  assert.deepEqual(pages.map(page => page.path), fresh.pages.map(page => page.path));
  const titles = new Set(pages.map(page => page.title));
  const descriptions = new Set(pages.map(page => page.description));
  assert.equal(titles.size, pages.length);
  assert.equal(descriptions.size, pages.length);
  for (const page of pages) {
    assert.ok(page.title.length <= 60, page.path + ' title ' + page.title.length);
    assert.ok(page.description.length >= 130 && page.description.length <= 155, page.path);
    assert.equal(page.canonical === undefined, true);
    assert.match('https://www.primebrokerage.ca' + page.path, /^https:\/\/www\.primebrokerage\.ca\/([a-z0-9\-/]*)$/);
  }
});

test('redirects follow the map and leave the test pages off the site', () => {
  const rows = parseCsv(fs.readFileSync('content/seo/redirect-map.csv', 'utf8'));
  const current = rows.filter(row => !row.source_site.includes('idxbroker'));
  assert.equal(current.length, 196);
  for (const omitted of OMITTED_PATHS) assert.equal(lookupRedirect(omitted), null);
  assert.equal(lookupRedirect('/all-residential'), '/residential/');
  assert.equal(lookupRedirect('/communities/london'), '/london/');
  assert.equal(lookupRedirect('/communities/woodstock'), '/oxford-county/');
  assert.equal(lookupRedirect('/listings/10224-lakeview-avenue'), '/grand-bend/waterfront/');
  assert.equal(listingAreaFallback('/listings/10224-lakeview-avenue'), '/grand-bend/waterfront/');
  assert.equal(hostRedirectTarget('commercial.primebrokerage.ca', '/sell-commercial-property', {}), null);
  assert.equal(
    hostRedirectTarget('www.longpointliving.ca', '/no-such-page', { LAUNCH_HOST_REDIRECTS: '1' }),
    'https://www.primebrokerage.ca/long-point/',
  );
  assert.equal(
    hostRedirectTarget('commercial.primebrokerage.ca', '/', { LAUNCH_HOST_REDIRECTS: '1' }),
    'https://www.primebrokerage.ca/commercial/',
  );
  assert.equal(sitemapEntries('communities').includes('/grand-bend/'), false);
  assert.equal(sitemapEntries('core').includes('/farms/'), false);
  assert.equal(sitemapEntries('communities').includes('/bayfield/residential/'), true);
});

test('server html includes the h1, listings module, canonical and noindex gate', async () => {
  const hub = pageByPath('/grand-bend/');
  const asset = pageByPath('/bayfield/residential/');
  assert.equal(hub.copyApproved, false);
  assert.equal(publiclyIndexable('/grand-bend/', { PRIME_PUBLIC: '1' }), false);
  assert.equal(publiclyIndexable('/bayfield/residential/', {}), false);
  assert.equal(publiclyIndexable('/bayfield/residential/', { PRIME_PUBLIC: '1' }), true);
  const server = http.createServer((request, response) => {
    const page = pageByPath(request.url);
    response.setHeader('content-type', 'text/html; charset=utf-8');
    response.end(renderDocument(page, { PRIME_PUBLIC: '1' }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const html = await fetch('http://127.0.0.1:' + port + '/grand-bend/').then(result => result.text());
  server.close();
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(html, /<h1>Grand Bend Homes for Sale<\/h1>/);
  assert.match(html, /rel="canonical" href="https:\/\/www\.primebrokerage\.ca\/grand-bend\/"/);
  assert.match(html, /noindex, nofollow/);
  assert.match(html, /Ask for recent Grand Bend sales/);
  assert.doesNotMatch(html, /data-todo-copy|id="listings"|id="sold-summary"|connected feed|TODO: approved/);
  assert.match(html, /href="\/home-valuation\/"/);
  assert.match(html, /BreadcrumbList/);
  assert.doesNotMatch(html, /\$[0-9]/);
  const assetHtml = renderDocument(asset, { PRIME_PUBLIC: '1' });
  assert.match(assetHtml, /name="robots" content="index, follow"/);
  assert.equal((assetHtml.match(/<h1\b/g) || []).length, 1);
  assert.match(assetHtml, /Bayfield Resale Homes/);
  assert.equal(GA_ID, 'G-VJ35R91YHD');
  assert.equal(analyticsEnabled({}), false);
  assert.equal(analyticsEnabled({ GA_ENABLED: '1' }), false);
  assert.equal(analyticsEnabled({ PRIME_PUBLIC: '1' }), true);
});
