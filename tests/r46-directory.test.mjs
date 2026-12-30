import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { ASSET_CLASSES, MAJOR_MARKETS } from '../lib/community-markets.mjs';

function imageUrls(source) {
  return [...source.matchAll(/\/images\/[A-Za-z0-9_./-]+\.(?:jpg|jpeg|png|webp)/g)].map(match => match[0]);
}

test('communities and homepage card photos stay unique', async () => {
  const communities = await fs.readFile('app/communities/page.tsx', 'utf8');
  const markets = await fs.readFile('lib/community-markets.mjs', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const communityImages = MAJOR_MARKETS.map(market => market.image);
  assert.equal(MAJOR_MARKETS.length, 10);
  assert.equal(communityImages.length, 10);
  assert.equal(new Set(communityImages).size, communityImages.length);
  for (const src of [
    '/images/areas/area-london.jpg',
    '/images/areas/area-port-stanley.jpg',
    '/images/communities/poi-oxford-county.jpg',
    '/images/communities/poi-perth-county.jpg',
    '/images/communities/poi-sarnia.jpg',
    '/images/communities/poi-south-huron.jpg',
    '/images/areas/area-grand-bend.jpg',
    '/images/communities/poi-huron-county.jpg',
    '/images/communities/poi-norfolk-long-point.jpg',
    '/images/communities/poi-chatham-kent.jpg',
  ]) {
    assert.equal(communityImages.includes(src), true, src);
    await fs.access('public' + src);
  }
  assert.equal(communityImages.includes('/images/areas/area-waterfront.jpg'), false);
  assert.equal(communityImages.includes('/images/areas/area-byron.jpg'), false);
  assert.equal(communityImages.includes('/images/areas/sellers-hero.jpg'), false);
  assert.equal(ASSET_CLASSES.find(item => item.name === 'Waterfront')?.image, '/images/areas/area-waterfront.jpg');
  assert.doesNotMatch(communities + markets, /area-byron|sellers-hero|areaPhoto|FALLBACK_AREA_PHOTO/);
  assert.match(communities, /Major markets/);
  assert.match(communities, /Explore by Asset Class/);
  assert.match(markets, /London & Middlesex/);
  assert.match(markets, /Norfolk County & Long Point/);
  assert.match(markets, /\/huron-county\//);
  assert.match(markets, /\/chatham-kent\//);
  assert.match(markets, /\/goderich\/waterfront\//);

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
