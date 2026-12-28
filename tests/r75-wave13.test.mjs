import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lookupRedirect, isPublicListingKey } from '../lib/seo-catalog.mjs';
import { AGENTS } from '../lib/roster.mjs';
import { allPages } from '../lib/seo-catalog.mjs';
import { sitePaths } from '../lib/public-routes.mjs';
import { isNewSubmarketPath } from '../lib/submarkets.mjs';
import { wave13RedirectRules } from '../lib/wave13-redirects.mjs';
import nextConfig from '../next.config.mjs';
import posts from '../public/blog.json' with { type: 'json' };

const ROSTER = new Set(AGENTS.map(agent => agent.slug));

const TOP_50 = [
  { url: '/', status: 200 },
  { url: '/our-agents/', status: 301, destination: '/our-team/' },
  { url: '/all-residential/', status: 301, destination: '/listings/' },
  { url: '/residential/', status: 301, destination: '/listings/' },
  { url: '/farms/', status: 200 },
  { url: '/commercial/', status: 200 },
  { url: '/find-an-agent/', status: 301, destination: '/our-team/' },
  { url: '/testimonials/', status: 200 },
  { url: '/contact-us/', status: 200 },
  ...[
    'justin-konikow', 'ryan-mclean', 'betty-fordyce', 'roger-horvath', 'lynette-gonyou',
    'jon-baker', 'amanda-pittao', 'alana-pawlaszyk', 'nathan-smith', 'rob-james-pelchat',
    'nolan-edmonds', 'mark-tyson', 'sam-gerofsky', 'jodie-baker', 'kellan-paniccia',
    'nick-vergeer', 'rob-sutherland', 'trevor-tyson', 'taylor-majerle', 'alex-bejenaru',
    'julie-varley', 'daniell-bernardo',
  ].map(slug => ({
    url: '/agents/' + slug + '/',
    status: 301,
    destination: ROSTER.has(slug) ? '/our-team/' + slug + '/' : '/our-team/',
  })),
  { url: '/listings/landings-port-stanley/', status: 301, destination: '/new-development/landings-port-stanley/' },
  { url: '/listings/landings-port-stanley-2/', status: 301, destination: '/new-development/landings-port-stanley/' },
  { url: '/listings/south-of-main-beach-town-villas-grand-bend/', status: 301, destination: '/new-development/south-of-main-grand-bend/' },
  { url: '/listings/wasko-lucan-townhomes-kent-villas/4/cm', status: 301, destination: '/new-development/kent-villas-lucan/' },
  { url: '/listings/wasko-lucan-townhomes-kent-villas/', status: 301, destination: '/new-development/kent-villas-lucan/' },
  { url: '/listings/westwood-estates-subdivision/', status: 301, destination: '/new-development/westwood-estates-parkhill/' },
  { url: '/listings/sunningdale-court/', status: 301, destination: '/new-development/sunningdale-court/' },
  { url: '/listings/134-lake-margaret-trail/', status: 301, destination: '/st-thomas/' },
  { url: '/listings/10224-lakeview-avenue/', status: 301, destination: '/grand-bend/waterfront/' },
  { url: '/listings/756-riverside-drive-unit-2-london-ontario-n6h-2s4/', status: 301, destination: '/london/' },
  { url: '/listings/7292-leighton-drive-port-franks-on-n0m-2l0/', status: 301, destination: '/port-franks/' },
  { url: '/listings/3442-silverleaf-chase-london-on/', status: 301, destination: '/london/' },
  { url: '/listings/49-gill-road/', status: 301, destination: '/grand-bend/waterfront/' },
  { url: '/listings/10607-glendon-drive-komoka-ontario-n0l-1r0/', status: 301, destination: '/komoka/' },
  { url: '/listings/10223-pinetree-drive-grand-bend-ontario-n0m-1t0/', status: 301, destination: '/grand-bend/' },
  { url: '/listings/61-deer-ridge-lane-huron-bluewater-ontario/', status: 301, destination: '/south-huron/' },
  { url: '/listings/42-scottsdale-street-london-on-n6p-1c7/', status: 301, destination: '/london/' },
  { url: '/listings/49-compass-trail-port-stanley/', status: 301, destination: '/port-stanley/' },
  { url: '/listings/94-mill-pond-crescent-dorchester-ontario-n0l-1g5/', status: 301, destination: '/dorchester/' },
  { url: '/moving-to-sarnia-lambton-shores-with-kids-a-parents-guide-to-the-best-neighborhoods/', status: 301, destination: '/blog/moving-to-sarnia-and-lambton-shores-family-relocation-guide/' },
];

function variants(url) {
  if (url === '/') return ['/'];
  const bare = url.replace(/\/+$/, '') || '/';
  return [bare, bare + '/'];
}

function destinationExists(destination) {
  const pages = new Set(allPages().map(page => page.path));
  const site = new Set(sitePaths().map(path => (path === '/' ? '/' : path + '/')));
  if (pages.has(destination) || site.has(destination) || isNewSubmarketPath(destination)) return true;
  const blog = destination.match(/^\/blog\/([^/]+)\/$/);
  if (blog) return posts.some(post => post.slug === blog[1]);
  const team = destination.match(/^\/our-team\/([^/]+)\/$/);
  if (team) return ROSTER.has(team[1]) && fs.existsSync('app/our-team/[slug]/page.tsx');
  if (/^\/new-development\/[^/]+\/$/.test(destination)) return fs.existsSync('app/new-development/[slug]/page.tsx');
  return false;
}

test('Wave 13 protects every top 50 Search Console URL', () => {
  assert.equal(TOP_50.length, 51);
  for (const row of TOP_50) {
    for (const path of variants(row.url)) {
      const destination = lookupRedirect(path);
      if (row.status === 200) {
        assert.equal(destination, null, path + ' must stay a live 200 route');
        assert.equal(destinationExists(path.endsWith('/') || path === '/' ? path : path + '/'), true, path);
        continue;
      }
      assert.equal(destination, row.destination, path);
      assert.equal(lookupRedirect(destination), null, destination + ' must be a final route');
      assert.equal(destinationExists(destination), true, destination);
      assert.notEqual(destination.replace(/\/+$/, ''), path.replace(/\/+$/, ''), path);
    }
  }
});

test('Wave 13 keeps MLS listing keys and the agents directory off the legacy catch-all', async () => {
  for (const key of ['X12345678', 'W1234567', 'SYNTHLONDON1', 'X123-4567']) {
    assert.equal(isPublicListingKey(key), true, key);
    assert.equal(lookupRedirect('/listings/' + key), null, key);
    assert.equal(lookupRedirect('/listings/' + key + '/'), null, key);
  }
  assert.equal(lookupRedirect('/listings/'), null);
  assert.equal(lookupRedirect('/agents'), null);
  assert.equal(lookupRedirect('/agents/'), null);
  assert.equal(lookupRedirect('/agents/not-a-real-agent/'), '/our-team/');
  assert.equal(lookupRedirect('/agents/unknown/profile/'), '/our-team/');
  const rules = wave13RedirectRules();
  const fallback = rules.findIndex(rule => rule.source === '/agents/:slug');
  const nested = rules.findIndex(rule => rule.source === '/agents/:slug/:path*');
  const specific = rules.findIndex(rule => rule.source === '/agents/justin-konikow');
  assert.ok(specific >= 0 && fallback > specific && nested > fallback);
  assert.equal(rules.some(rule => rule.source === '/agents' || rule.source === '/agents/' || rule.source === '/agents/:path*'), false);
  const nextRules = await nextConfig.redirects();
  assert.equal(nextRules.some(rule => rule.source === '/agents' || rule.source === '/agents/' || rule.source === '/agents/:path*'), false);
  assert.equal(nextRules.some(rule => rule.source === '/agents/:slug' && rule.destination === '/our-team/' && rule.permanent), true);
});

test('the excluded Pinetree listing redirects to Grand Bend and is not published', () => {
  assert.equal(lookupRedirect('/listings/10223-pinetree-drive-grand-bend-ontario-n0m-1t0/'), '/grand-bend/');
  const publicRoots = ['app', 'components'];
  for (const root of publicRoots) {
    const stack = [root];
    while (stack.length) {
      const current = stack.pop();
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        const next = current + '/' + entry.name;
        if (entry.isDirectory()) stack.push(next);
        else if (/\.(tsx|ts|mjs|css|json)$/.test(entry.name)) {
          assert.doesNotMatch(fs.readFileSync(next, 'utf8'), /pinetree/i, next);
        }
      }
    }
  }
});
