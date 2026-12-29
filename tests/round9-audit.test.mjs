import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AreaCountLine, listingCountPlan } from '../lib/area-count-line.mjs';
import { areaFaqs, farmFaqs } from '../lib/area-faqs.mjs';
import { MemberSoldSignIn, SoldGatePlaceholder } from '../lib/sold-gate.mjs';
import { VALUE_RANGE_PROMISE } from '../lib/seller-copy.mjs';
import { allPages } from '../lib/seo-catalog.mjs';

function countLine(html) {
  return (html.match(/class="pilot-stat"/g) || []).length;
}

test('the active listing count renders once above the grid', () => {
  assert.deepEqual(listingCountPlan({ countArea: true, statsCount: true }), ['server']);
  assert.equal(listingCountPlan({ countArea: true, statsCount: true }).length, 1);
  assert.deepEqual(listingCountPlan({ countArea: false, statsCount: true }), ['stats']);
  assert.deepEqual(listingCountPlan({ countArea: false, statsCount: false }), []);
  const plan = listingCountPlan({ countArea: true, statsCount: true });
  const html = [
    plan.includes('server') || plan.includes('stats')
      ? renderToStaticMarkup(createElement(AreaCountLine, { count: 8, label: 'active listings in Byron.' }))
      : '',
    '<div class="pilot-listings"></div>',
  ].join('');
  assert.equal(countLine(html), 1);
  assert.match(html, /<strong>8<\/strong> active listings in Byron\./);
  assert.ok(html.indexOf('pilot-stat') < html.indexOf('pilot-listings'));
  assert.equal(renderToStaticMarkup(createElement(AreaCountLine, { count: 0, label: 'active listings in Byron.' })), '');
  assert.match(renderToStaticMarkup(createElement(AreaCountLine, { count: 1, label: 'active listings in Komoka.' })), /<strong>1<\/strong> active listing in Komoka\./);
});

test('area pages keep a single count source above the listing grid', async () => {
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  const deferred = await fs.readFile('components/DeferredListings.tsx', 'utf8');
  const gridAt = pilot.indexOf('<AreaBoard');
  const aboutAt = pilot.indexOf('data-area-about');
  assert.equal((pilot.match(/<AreaCount/g) || []).length, 0);
  assert.match(pilot, /countLabel=\{countArea \? 'active listings in ' \+ area \+ '\.' : ''\}/);
  assert.ok(gridAt > -1 && aboutAt > gridAt);
  assert.match(pilot, /listingCountPlan/);
  assert.doesNotMatch(deferred, /pilot-stat/);
  const byron = await fs.readFile('components/pilots/byron.tsx', 'utf8');
  assert.match(byron, /countArea="byron"/);
});

test('area questions are visitor questions without page meta or invented numbers', () => {
  const byron = areaFaqs('Byron');
  const bend = areaFaqs('Grand Bend');
  assert.equal(byron[0].q, 'How long do homes take to sell in Byron?');
  assert.equal(bend[0].q, 'What should I know about buying near the lake in Grand Bend?');
  for (const item of [...byron, ...bend, ...areaFaqs('Exeter'), ...farmFaqs('Huron County'), ...farmFaqs('South Huron')]) {
    assert.doesNotMatch(item.q + ' ' + item.a, /What does this page show|automated listing email|BB Ranch/);
    assert.equal(/\d/.test(item.a), false, item.q);
  }
  assert.doesNotMatch(farmFaqs('Huron County').map(item => item.a).join(' '), /sold by/);
});

test('farm pages keep the FAQ block and the observe-only lede', async () => {
  const huron = await fs.readFile('components/pilots/huron-county-farms.tsx', 'utf8');
  const south = await fs.readFile('components/pilots/south-huron-farms.tsx', 'utf8');
  assert.match(huron, /farmFaqs\('Huron County'\)/);
  assert.match(south, /farmFaqs\('South Huron'\)/);
  assert.match(huron, /Huron County farms, with people who understand farming/);
  assert.doesNotMatch(huron + south, /sold by people who understand farming|BB Ranch/);
  const catalog = allPages().filter(page => page.path === '/huron-county/farms/' || page.path === '/south-huron/farms/');
  assert.equal(catalog.length, 2);
  for (const page of catalog) {
    assert.equal(page.priority, 'HOLD');
    assert.equal(page.copyApproved, false);
  }
});

test('signed-out sold HTML is the sign-in gate and a static blur', () => {
  const gate = renderToStaticMarkup(createElement(MemberSoldSignIn, { error: '' }));
  assert.match(gate, /Member sign-in/);
  assert.match(gate, /action="\/api\/member\/login"/);
  assert.equal((gate.match(/sold-card|data-listing-card|<article/g) || []).length, 0);
  assert.doesNotMatch(gate, /ClosePrice|ListingKey|UnparsedAddress|\$[0-9]/);
  const strip = renderToStaticMarkup(createElement(SoldGatePlaceholder, { area: 'Byron' }));
  assert.match(strip, /data-sold-gate="signed-out"/);
  assert.match(strip, /Recently sold nearby/);
  assert.match(strip, /class="sold-blur"/);
  assert.equal((strip.match(/<span/g) || []).length, 3);
  assert.equal((strip.match(/sold-card|data-listing-card|<article/g) || []).length, 0);
  assert.doesNotMatch(strip, /ClosePrice|ListingKey|UnparsedAddress|StreetNumber|ListPrice|\$[0-9]/);
  assert.equal(strip.includes('data-'), strip.includes('data-sold-gate'));
});

test('thank-you copy drops the automatic products and the curious session link', async () => {
  const form = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  const thanks = form.slice(form.indexOf('if (step === 3)'), form.indexOf('valuation-steps'));
  assert.match(thanks, /VALUE_RANGE_PROMISE/);
  assert.equal((thanks.match(/VALUE_RANGE_PROMISE/g) || []).length, 1);
  assert.doesNotMatch(thanks, /market snapshot|Seller Prep|home value update|Want a full pricing plan|comparable sales|sold /i);
  assert.match(thanks, /path === 'soon' \|\| path === 'plan'/);
  assert.match(form, /Request this time/);
  assert.match(form, /Thanks, we&apos;ve got your request\./);
  assert.equal(VALUE_RANGE_PROMISE, 'A PRIME local specialist is reviewing your home now and will reach out shortly with your value range.');
});

test('the review line is mounted once on the home page', async () => {
  const home = await fs.readFile('app/page.tsx', 'utf8');
  assert.match(home, /<ProofBar \/>/);
  assert.doesNotMatch(home, /ReviewsBlock/);
  const files = [
    'app/page.tsx',
    'app/home-valuation/page.tsx',
    'app/testimonials/page.tsx',
    'components/AreaPilot.tsx',
    'components/PlatformLanding.tsx',
  ];
  for (const file of files) {
    const source = await fs.readFile(file, 'utf8');
    const both = source.includes('ProofBar') && source.includes('ReviewsBlock');
    assert.equal(both, false, file);
  }
});

test('hub headings use the homes-for-sale phrase and keep the old titles only where they differ', () => {
  const bend = allPages().find(page => page.path === '/grand-bend/');
  const london = allPages().find(page => page.path === '/london/');
  assert.equal(bend.h1, 'Grand Bend Homes for Sale');
  assert.equal(bend.title, 'Grand Bend Homes for Sale: Waterfront and Land');
  assert.match(bend.description, /Grand Bend real estate on Lake Huron/);
  assert.equal(london.h1, 'London Homes for Sale');
  assert.equal(london.title, 'London Homes for Sale and Commercial Property');
  assert.match(london.description, /London, Ontario real estate/);
});
