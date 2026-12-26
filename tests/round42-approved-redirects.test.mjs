import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  APPROVED_REDIRECTS,
  GONE_PATHS,
  KEEP_PATHS,
  approvedHostRedirect,
  approvedPathRedirect,
  barePath,
  isGonePath,
  isKeepPath,
} from '../lib/approved-redirects.mjs';
import { lookupRedirect } from '../lib/seo-catalog.mjs';
import { allPages } from '../lib/seo-catalog.mjs';
import { isNewSubmarketPath } from '../lib/submarkets.mjs';
import posts from '../public/blog.json' with { type: 'json' };

function variants(path) {
  const bare = barePath(path);
  if (bare === '/') return ['/'];
  if (bare.endsWith('.xml')) return [bare, bare + '/'];
  return [bare, bare + '/'];
}

function destinationOf(row) {
  return row.destination === '/sitemap.xml' ? '/sitemap.xml' : (row.destination.endsWith('/') ? row.destination : row.destination + '/');
}

function targetExists(destination) {
  if (destination === '/sitemap.xml') return fs.existsSync('app/sitemap.xml/route.ts');
  const pages = new Set(allPages().map(page => page.path));
  if (pages.has(destination) || isNewSubmarketPath(destination)) return true;
  if (destination === '/blog/' || destination === '/about/' || destination === '/our-team/' || destination === '/home-valuation/' || destination === '/') return true;
  const slug = destination.match(/^\/blog\/([^/]+)\/$/);
  if (slug) return posts.some(post => post.slug === slug[1]);
  if (/^\/new-development\/[^/]+\/$/.test(destination)) return fs.existsSync('app/new-development/[slug]/page.tsx');
  return false;
}

test('the approved map has 181 redirects, 3 gone paths, and 11 keep paths', () => {
  assert.equal(APPROVED_REDIRECTS.length, 181);
  assert.equal(GONE_PATHS.length, 3);
  assert.equal(KEEP_PATHS.length, 11);
  const keys = APPROVED_REDIRECTS.map(row => row.host + ' ' + (barePath(row.source) || row.source));
  assert.equal(new Set(keys).size, keys.length);
});

test('every approved redirect lands on its final target in one hop', () => {
  for (const row of APPROVED_REDIRECTS) {
    const destination = destinationOf(row);
    assert.equal(lookupRedirect(destination), null, destination);
    assert.equal(targetExists(destination), true, destination);
    for (const path of variants(row.source)) {
      if (row.host === 'www.primebrokerage.ca') {
        if (path === '/agents' || path === '/agents/' || /^\/agents\/(justin-konikow|sam-gerofsky|julie-varley|alex-bejenaru|kimberley-depencier|nolan-edmonds|betty-fordyce|lynette-gonyou|kyle-henry|roger-horvath|ryan-mclean|kellan-paniccia|alana-pawlaszyk|rob-james-pelchat|sandra-chenier|adnan-selimovic|nathan-smith|rob-sutherland|trevor-tyson)\/?$/.test(path)) {
          assert.equal(lookupRedirect(path), null, path);
          continue;
        }
        assert.equal(lookupRedirect(path), destination, row.host + ' ' + path);
        assert.equal(approvedPathRedirect(path), destination, path);
      } else {
        assert.equal(approvedHostRedirect(row.host, path), 'https://www.primebrokerage.ca' + destination, row.host + ' ' + path);
        if (barePath(row.source) !== '/' && barePath(row.source) !== '/blog') {
          assert.equal(lookupRedirect(path), destination, path);
        }
      }
    }
  }
  assert.equal(lookupRedirect('/sitemap/'), '/sitemap.xml');
  assert.equal(lookupRedirect('/property-states/canada/'), '/communities/');
  assert.equal(lookupRedirect('/agents/justin-konikow'), null);
  assert.equal(lookupRedirect('/agents/justin-konikow/'), null);
  assert.equal(lookupRedirect('/agents/amanda-pittao/'), '/our-team/');
  assert.equal(lookupRedirect('/'), null);
  assert.equal(lookupRedirect('/blog'), null);
  assert.equal(lookupRedirect('/blog/'), null);
});

test('gone paths are marked gone and keep paths are not redirected', () => {
  for (const path of GONE_PATHS) {
    for (const variant of variants(path)) {
      assert.equal(isGonePath(variant), true, variant);
      assert.equal(lookupRedirect(variant), null, variant);
    }
  }
  for (const path of KEEP_PATHS) {
    for (const variant of variants(path)) {
      assert.equal(isKeepPath(variant), true, variant);
      assert.equal(lookupRedirect(variant), null, variant);
    }
  }
  const middleware = fs.readFileSync('middleware.ts', 'utf8');
  assert.match(middleware, /isGonePath/);
  assert.match(middleware, /status: 410/);
  const profile = fs.readFileSync('app/agents/[slug]/page.tsx', 'utf8');
  assert.match(profile, /AgentProfile/);
  assert.match(profile, /justin-konikow|agentProfile/);
});
