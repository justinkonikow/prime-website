import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { allPages, lookupRedirect } from '../lib/seo-catalog.mjs';
import { isNewSubmarketPath } from '../lib/submarkets.mjs';
import { AGENTS } from '../lib/roster.mjs';

const FILES = [
  'components/Chrome.tsx',
  'components/SiteHeader.tsx',
  'components/SiteFooter.tsx',
  'components/HeroSlides.tsx',
  'app/page.tsx',
  'app/farms/page.tsx',
  'app/commercial/page.tsx',
  'app/waterfront/page.tsx',
  'app/new-development/page.tsx',
  'app/sellers/page.tsx',
  'app/not-found.tsx',
  'app/our-team/page.tsx',
  'app/alerts/page.tsx',
  'components/AccountDesk.tsx',
  'components/AreaPilot.tsx',
  'components/pilots/byron.tsx',
  'app/waterfront/page.tsx',
  'components/pilots/huron-county-farms.tsx',
];

function hasPage(value) {
  const bare = String(value || '/').split('?')[0].split('#')[0];
  const parts = bare.split('/').filter(Boolean);
  if (parts.length === 0) return fs.existsSync('app/page.tsx');
  if (fs.existsSync(path.join('app', ...parts, 'page.tsx'))) return true;
  if (parts[0] === 'agents' && parts.length === 2) return false;
  if (parts[0] === 'listings' && parts.length === 2) return true;
  if (parts[0] === 'blog' && parts.length <= 2) return fs.existsSync(parts.length === 1 ? 'app/blog/page.tsx' : 'app/blog/[slug]/page.tsx');
  if (parts[0] === 'new-development' && parts.length === 2) return fs.existsSync('app/new-development/[slug]/page.tsx');
  const canonical = '/' + parts.join('/') + '/';
  if (isNewSubmarketPath(canonical)) return true;
  return allPages().some(page => page.path === canonical);
}

function resolveRoute(value) {
  let current = value.split('?')[0].split('#')[0];
  if (current.length > 1) current = current.replace(/\/+$/, '') || '/';
  for (let hop = 0; hop < 4; hop += 1) {
    const destination = lookupRedirect(current);
    if (!destination) return current;
    if (destination.startsWith('http')) return destination;
    current = destination.replace(/\/+$/, '') || '/';
  }
  return current;
}

test('every linked route renders on this site', () => {
  const hrefs = new Set();
  for (const file of FILES) {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(/href[=:]\s*\{?["'](\/[^"'#?]*)/g)) hrefs.add(match[1]);
    for (const match of source.matchAll(/\[['"](\/[^'"#?]+)['"]/g)) hrefs.add(match[1]);
  }
  assert.ok(hrefs.has('/alerts') || hrefs.has('/alerts/'));
  assert.ok(hrefs.has('/commercial/'));
  const failures = [];
  for (const href of hrefs) {
    if (href.startsWith('//')) continue;
    const finalPath = resolveRoute(href);
    if (finalPath.startsWith('http')) failures.push(href + ' -> ' + finalPath);
    else if (!hasPage(finalPath)) failures.push(href + ' -> ' + finalPath);
  }
  assert.deepEqual(failures, []);
  assert.equal(hasPage(resolveRoute('/agents')), true);
  assert.equal(hasPage(resolveRoute('/communities/exeter')), true);
  assert.equal(resolveRoute('/agents').includes('primebrokerage.ca'), false);
  assert.equal(resolveRoute('/communities/exeter').includes('primebrokerage.ca'), false);
});
