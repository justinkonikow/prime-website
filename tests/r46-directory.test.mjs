import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

function imageUrls(source) {
  return [...source.matchAll(/\/images\/[A-Za-z0-9_./-]+\.(?:jpg|jpeg|png|webp)/g)].map(match => match[0]);
}

test('communities and homepage card photos stay unique', async () => {
  const communities = await fs.readFile('app/communities/page.tsx', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const communityImages = imageUrls(communities);
  assert.equal(communityImages.length, 6);
  assert.equal(new Set(communityImages).size, communityImages.length);
  for (const src of [
    '/images/areas/area-byron.jpg',
    '/images/areas/area-grand-bend.jpg',
    '/images/areas/area-waterfront.jpg',
    '/images/areas/area-port-stanley.jpg',
    '/images/areas/area-london.jpg',
    '/images/areas/sellers-hero.jpg',
  ]) {
    assert.equal(communityImages.includes(src), true, src);
    await fs.access('public' + src);
  }
  assert.doesNotMatch(communities, /asset-residential|asset-recreational|areaPhoto|FALLBACK_AREA_PHOTO/);
  assert.match(communities, /London & Middlesex/);
  assert.match(communities, /Lake Huron Coast/);
  assert.match(communities, /Elgin & Lake Erie/);
  assert.match(communities, /Huron, Perth & Oxford/);
  assert.match(communities, /\/huron-county\//);
  assert.match(communities, /\/chatham-kent\//);

  const assetBlock = home.slice(home.indexOf('const assetClasses'), home.indexOf('export default function HomePage'));
  const areaBlock = home.slice(home.indexOf('Popular areas'), home.indexOf('hc-pulse'));
  const homeImages = imageUrls(assetBlock).concat(imageUrls(areaBlock));
  assert.ok(homeImages.length >= 9);
  assert.equal(new Set(homeImages).size, homeImages.length);
  assert.doesNotMatch(communities + home, /\u2014/);
});

test('header logo and signup stay usable', async () => {
  const css = await fs.readFile('app/claude.css', 'utf8');
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const account = await fs.readFile('components/AccountDesk.tsx', 'utf8');
  const accounts = await fs.readFile('lib/vow-accounts.mjs', 'utf8');
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  assert.match(chrome, /prime-logo-navy\.png/);
  assert.match(css, /\.site-chrome \.prime-nav > a:first-child \{[\s\S]*min-width: 110px/);
  assert.match(css, /\.site-chrome \.prime-nav > a:first-child \{[\s\S]*flex-shrink: 0/);
  assert.match(css, /object-fit: contain/);
  assert.match(account, /minLength=\{8\}/);
  assert.match(account, /id="accept-terms"/);
  assert.match(account, /htmlFor="accept-terms"/);
  assert.match(account, /Accept Terms of Service/);
  assert.doesNotMatch(account, /disabled=\{!receipt\}/);
  assert.doesNotMatch(account, /minLength=\{12\}/);
  assert.match(accounts, /length >= 8/);
  assert.match(accounts, /8 to 128 characters/);
  assert.match(pilot, /area-intro/);
  assert.match(pilot, /areaIntro/);
  assert.doesNotMatch(account + pilot, /\u2014/);
});
