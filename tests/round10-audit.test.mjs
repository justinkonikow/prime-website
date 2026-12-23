import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { allPages } from '../lib/seo-catalog.mjs';
import { pageMetadata } from '../lib/page-metadata.mjs';
import { areaLede } from '../lib/area-lede.mjs';
import { areaWatchHref } from '../lib/area-watch.mjs';
import { valuationPreview } from '../lib/valuation-preview.mjs';
import { PICKER_NOTE, SESSION_FOLLOW_UP, VALUE_RANGE_PROMISE } from '../lib/seller-copy.mjs';
import { visitorMessage } from '../lib/visitor-mail.mjs';
import { SoldGatePlaceholder } from '../lib/sold-gate.mjs';
import { soldGet } from '../lib/vow-member-routes.mjs';
import { smokeFindings } from '../scripts/smoke.mjs';

function homesWords(title) {
  return (String(title || '').match(/\bHomes\b/g) || []).length;
}

async function sourceFiles(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await sourceFiles(full));
    else if (/\.(tsx|ts|mjs|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

test('the blurred sold strip is static placeholder markup on every page that shows it', async () => {
  const roots = ['app', 'components', 'lib'];
  const blurFiles = [];
  const nearbyFiles = [];
  for (const root of roots) {
    for (const file of await sourceFiles(root)) {
      const source = await fs.readFile(file, 'utf8');
      if (source.includes('sold-blur')) blurFiles.push(file);
      if (source.includes('<SoldNearby') || source.includes('function SoldNearby')) nearbyFiles.push(file);
    }
  }
  assert.deepEqual(blurFiles, ['lib/sold-gate.mjs']);
  assert.deepEqual(nearbyFiles.sort(), ['app/waterfront/page.tsx', 'components/AreaPilot.tsx', 'components/SoldNearby.tsx']);
  const nearby = await fs.readFile('components/SoldNearby.tsx', 'utf8');
  const signedOut = nearby.indexOf('if (!session) return <SoldGatePlaceholder');
  const fetched = nearby.indexOf('searchSold');
  assert.ok(signedOut > -1 && signedOut < fetched);
  const beforeFetch = nearby.slice(nearby.indexOf('export async function SoldNearby'), signedOut);
  assert.equal(beforeFetch.includes('searchSold'), false);
  assert.equal(beforeFetch.includes('createVowClient('), false);
  const gate = await fs.readFile('lib/sold-gate.mjs', 'utf8');
  const placeholder = gate.slice(gate.indexOf('function SoldGatePlaceholder'));
  assert.doesNotMatch(placeholder, /fetch\(|searchSold|await |ClosePrice|ListingKey|UnparsedAddress/);
  const strip = renderToStaticMarkup(createElement(SoldGatePlaceholder, { area: 'Byron' }));
  assert.match(strip, /data-sold-gate="signed-out"/);
  assert.match(strip, /<span><\/span><span><\/span><span><\/span>/);
  assert.equal((strip.match(/sold-card|data-listing-card|<article/g) || []).length, 0);
  assert.doesNotMatch(strip, /ClosePrice|ListingKey|UnparsedAddress|\$[0-9]/);
  const soldPage = await fs.readFile('app/sold/page.tsx', 'utf8');
  assert.match(soldPage, /MemberSoldSignIn/);
  assert.doesNotMatch(soldPage, /sold-blur|SoldNearby/);
  for (const url of ['http://127.0.0.1/api/sold', 'http://127.0.0.1/api/sold/']) {
    const response = await soldGet(new Request(url));
    assert.equal(response.status, 401, url);
    const body = await response.text();
    assert.equal(body.includes('ClosePrice'), false);
    assert.equal(body.includes('ListingKey'), false);
  }
});

test('page titles do not repeat the word Homes', () => {
  const bend = allPages().find(page => page.path === '/grand-bend/');
  const london = allPages().find(page => page.path === '/london/');
  assert.equal(london.title, 'London Homes for Sale and Commercial Property');
  assert.equal(bend.title, 'Grand Bend Homes for Sale: Waterfront and Land');
  assert.equal(london.h1, 'London Homes for Sale');
  assert.equal(bend.h1, 'Grand Bend Homes for Sale');
  for (const page of allPages()) {
    assert.ok(homesWords(page.title) <= 1, page.path + ' ' + page.title);
  }
  assert.equal(pageMetadata('/new-development').title, 'New Homes for Sale | PRIME Real Estate');
  assert.ok(homesWords(pageMetadata('/new-development').title) <= 1);
});

test('community ledes invite a specialist without the old stock line', async () => {
  assert.equal(areaLede('London'), 'See current London listings, or ask a PRIME specialist about any property here.');
  assert.equal(areaLede('Exeter'), 'See current Exeter listings, or ask a PRIME specialist about any property here.');
  assert.equal(areaLede('Grand Bend'), 'See current Grand Bend listings, or ask a PRIME specialist about any property here.');
  const pilot = await fs.readFile('components/CommunityPilot.tsx', 'utf8');
  assert.match(pilot, /areaLede\(name\)/);
  for (const root of ['app', 'components', 'lib']) {
    for (const file of await sourceFiles(root)) {
      const source = await fs.readFile(file, 'utf8');
      assert.equal(source.includes('one way to ask a specialist'), false, file);
    }
  }
});

test('curious thank-you offers the area watch and the office phone, and soon does not promise today', async () => {
  const form = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  const thanks = form.slice(form.indexOf('if (step === 3)'), form.indexOf('valuation-steps'));
  assert.match(thanks, /Ask PRIME to watch this area/);
  assert.match(thanks, /curiousWatchHref\(draft\.area \|\| initialArea\)/);
  assert.match(thanks, /tel:' \+ WEBSITE_PHONE_TEL/);
  assert.match(thanks, /\{SESSION_FOLLOW_UP\}/);
  assert.match(thanks, /\{PICKER_NOTE\}/);
  assert.doesNotMatch(thanks, /call you today|business morning|first thing the next/);
  assert.equal(SESSION_FOLLOW_UP, 'A PRIME local specialist is reviewing your home now and will reach out shortly with your value range.');
  assert.equal(PICKER_NOTE, "No time works? We'll email your value range either way.");
  assert.equal(areaWatchHref('London'), '/london/#area-alert');
  assert.equal(areaWatchHref('Exeter'), '/exeter/#area-alert');
  assert.equal(areaWatchHref('Grand Bend'), '/grand-bend/#area-alert');
  assert.equal(areaWatchHref('Byron'), '/london/byron/#area-alert');
  assert.equal(areaWatchHref(''), '/alerts/');
  assert.equal(areaWatchHref('Bluewater'), '/alerts/?area=Bluewater');
  for (const page of allPages()) {
    if (page.pageTemplate !== 'community_hub') continue;
    assert.equal(areaWatchHref(page.communityName), page.path + '#area-alert', page.communityName);
  }
  const banned = /call you today|we'll call you today|first thing the next business|business morning|same-day call|after-hours/i;
  for (const root of ['app', 'components', 'lib']) {
    for (const file of await sourceFiles(root)) {
      const source = await fs.readFile(file, 'utf8');
      assert.equal(banned.test(source), false, file);
    }
  }
  const soon = visitorMessage({
    name: 'Preview Person',
    email: 'preview@example.invalid',
    consent: true,
    kind: 'walkthrough',
    city: 'London',
    propertyAddress: '1 Sample Street',
    timeline: '0-3',
    sourcePage: '/home-valuation/',
  }, { SITE_ORIGIN: 'https://prototype.primebrokerage.ca' });
  assert.match(soon.text, new RegExp(SESSION_FOLLOW_UP.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.equal((soon.text.match(/within one business day/g) || []).length, 0);
  assert.match(soon.text, /will reach out shortly with your value range/);
  assert.doesNotMatch(soon.text, /call you today|business morning|first thing the next/);
});

test('thanks timeline query is a preview alias and does not apply without the preview flag', async () => {
  assert.equal(valuationPreview({ preview: 'thanks', timeline: 'soon' }), 'soon');
  assert.equal(valuationPreview({ preview: 'thanks', timeline: 'plan' }), 'plan');
  assert.equal(valuationPreview({ preview: 'thanks', timeline: 'curious' }), 'curious');
  assert.equal(valuationPreview({ preview: 'thanks' }), 'thanks');
  assert.equal(valuationPreview({ preview: 'soon', timeline: 'curious' }), 'soon');
  assert.equal(valuationPreview({ timeline: 'soon' }), '');
  assert.equal(valuationPreview({ preview: 'launch', timeline: 'soon' }), '');
  const page = await fs.readFile('app/home-valuation/page.tsx', 'utf8');
  assert.match(page, /valuationPreview\(query\)/);
  const form = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  const submit = form.slice(form.indexOf('async function submit'), form.indexOf('async function book'));
  assert.ok(submit.indexOf('if (preview)') < submit.indexOf('sendLead'));
  const readme = await fs.readFile('README.md', 'utf8');
  assert.match(readme, /preview=thanks&timeline=soon/);
  assert.match(readme, /preview=thanks&timeline=plan/);
  assert.match(readme, /preview=thanks&timeline=curious/);
  assert.match(readme, /real submit ignores them/);
});

test('the smoke checker stays on status and aggregate markup', () => {
  const shell = path => '<div class="thank-you" data-value-path="' + path + '">';
  const soon = shell('soon') + '<p>' + SESSION_FOLLOW_UP + '</p><p>' + PICKER_NOTE + '</p><button>Request this time</button>';
  const plan = shell('plan') + '<p>' + SESSION_FOLLOW_UP + '</p><p>' + PICKER_NOTE + '</p><button>Request this time</button>';
  const curious = shell('curious') + '<p>Thanks, we\'ve got your request.</p><p>' + VALUE_RANGE_PROMISE + '</p><a href="/alerts/">Ask PRIME to watch this area</a><a href="tel:+15194739992">519 473 9992</a>';
  const sample = (body, status = 200) => ({ status, robots: 'noindex, nofollow', body });
  const previews = {
    soon: sample(soon),
    plan: sample(plan),
    curious: sample(curious),
    thanksSoon: sample(soon),
    thanksPlan: sample(plan),
    thanksCurious: sample(curious),
  };
  const clean = {
    health: sample('{"ok":true}'),
    home: sample('<html><head><meta name="robots" content="noindex, nofollow"></head><body><h1>PRIME</h1></body></html>'),
    soldApi: { status: 401, robots: 'noindex, nofollow', body: '{"ok":false}' },
    soldApiSlash: { status: 401, robots: 'noindex, nofollow', body: '{"ok":false}' },
    soldPage: sample('<html><body><h2>Member sign-in</h2><form action="/api/member/login"></form></body></html>'),
    previews,
  };
  assert.deepEqual(smokeFindings(clean), []);
  const leaked = { ...clean, soldPage: sample('<html><body><article class="sold-card">hidden</article></body></html>') };
  assert.ok(smokeFindings(leaked).some(item => item.includes('sold page failed the gate')));
  const tagged = { ...clean, home: sample('<html><script>gtag("config","G-VJ35R91YHD")</script></html>') };
  assert.ok(smokeFindings(tagged).some(item => item.includes('analytics')));
});
