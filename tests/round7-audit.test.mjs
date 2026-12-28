import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { analyticsBootstrap } from '../lib/analytics-snippet.mjs';
import { confirmedLeadEvent } from '../lib/analytics-events.mjs';
import { analyticsEnabled, appRedirects, previewAnalyticsEnabled, listingAreaFallback, lookupRedirect, allPages, MOVED_AREA_REDIRECTS } from '../lib/seo-catalog.mjs';
import { specialistAsk } from '../lib/cta.mjs';
import { soldGet } from '../lib/vow-member-routes.mjs';

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(tsx|ts|mjs|css)$/.test(entry.name)) files.push(full);
  }
  return files;
}

test('brand lines and area routes stay on the final addresses', () => {
  const files = [...walk('app'), ...walk('components'), ...walk('lib')];
  const hits = [];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    if (/locally owned|global reach/i.test(text)) hits.push(file);
    if (file.startsWith('lib/seo-catalog')) continue;
    if (text.replaceAll('/images/areas/', '').includes('/areas/')) hits.push(file + ' areas');
    if (/href=["']\/agents\/?["']/.test(text) && !file.includes('AgentProfile') && !file.includes('agents/page')) hits.push(file + ' agents');
  }
  assert.deepEqual(hits, []);
  assert.equal(fs.existsSync('app/areas'), false);
  for (const page of allPages()) {
    if (page.path === '/residential/') {
      assert.equal(lookupRedirect(page.path), '/listings/', page.path);
      continue;
    }
    assert.equal(lookupRedirect(page.path), null, page.path);
  }
  for (const [from, to] of MOVED_AREA_REDIRECTS) {
    assert.equal(lookupRedirect(from), to);
    assert.equal(lookupRedirect(from + '/'), to);
    assert.equal(allPages().some(page => page.path === from + '/'), false);
    assert.equal(appRedirects().find(rule => rule.source === from).statusCode, 301);
  }
  assert.equal(lookupRedirect('/listings/49-gill-road'), '/grand-bend/waterfront/');
  assert.equal(listingAreaFallback('/listings/558-crumlin-sideroad'), '/london/vacant-land/');
  assert.equal(specialistAsk('Exeter'), 'Ask an Exeter specialist');
  assert.equal(specialistAsk('Grand Bend'), 'Ask a Grand Bend specialist');
});

test('analytics stays off unless the public switch is set', () => {
  assert.equal(analyticsEnabled({}), false);
  assert.equal(analyticsEnabled({ GA_ENABLED: '1' }), false);
  assert.equal(previewAnalyticsEnabled({}), false);
  assert.equal(previewAnalyticsEnabled({ GA_DEBUG_PREVIEW: '1' }), true);
  const script = analyticsBootstrap({ id: 'G-TEST', debug: true });
  new Function(script);
  assert.match(script, /phone_call_click/);
  assert.match(script, /email_click/);
  assert.match(script, /idx_search/);
  assert.doesNotMatch(script, /click_to_call|click_email/);
  assert.doesNotMatch(script, /send_page_view: true/);
  const live = analyticsBootstrap({ id: 'G-TEST', debug: false });
  new Function(live);
  assert.match(live, /send_page_view: true/);
  const seen = new Set();
  const first = confirmedLeadEvent({ ok: true, reference: 'ref-1' }, { lead_type: 'valuation', source_page: '/home-valuation/?x=1', asset_class: 'seller', area: 'London' }, seen);
  assert.equal(first.name, 'generate_lead');
  assert.equal(first.params.source_page, '/home-valuation/');
  assert.equal(confirmedLeadEvent({ ok: true, reference: 'ref-1' }, { lead_type: 'valuation', source_page: '/home-valuation/' }, seen), null);
  assert.equal(confirmedLeadEvent({ ok: true, testOnly: true, reference: 'ref-2' }, { lead_type: 'valuation', source_page: '/home-valuation/' }, seen), null);
  assert.equal(confirmedLeadEvent({ ok: false, reference: 'ref-3' }, { lead_type: 'valuation', source_page: '/home-valuation/' }, seen), null);
  const activity = fs.readFileSync('components/AccountActivity.tsx', 'utf8');
  assert.match(activity, /sendBeacon/);
  assert.match(activity, /1500/);
  const route = fs.readFileSync('app/api/account/[action]/route.ts', 'utf8');
  assert.match(route, /status: 204/);
});

test('signed-out sold search is refused', async () => {
  const response = await soldGet(new Request('https://prototype.primebrokerage.ca/api/sold'));
  assert.ok(response.status === 401 || response.status === 403);
  const sold = fs.readFileSync('app/sold/page.tsx', 'utf8');
  assert.match(sold, /!session \? <MemberSoldSignIn/);
  assert.match(sold, /: <Results/);
  assert.match(fs.readFileSync('components/ValuationForm.tsx', 'utf8'), /Request this time/);
  assert.match(fs.readFileSync('components/ValuationForm.tsx', 'utf8'), /Choose a time that works for your call/);
});
