import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ALLOWED_TAGS, INSIDERS_CONSENT, tagsForSignup, validateInsidersSignup } from '../lib/insiders-copy.mjs';
import { handleInsidersSignup, resetInsidersSignupState } from '../lib/insiders-signup.mjs';
import { handRaiseQualifies, validateHandRaise } from '../lib/hand-raise.mjs';
import { OFFICE_LINE, PHONE_DISPLAY } from '../lib/seller-copy.mjs';

function request(body, headers = {}) {
  return {
    headers: {
      get(name) {
        const key = String(name).toLowerCase();
        if (key === 'cookie') return headers.cookie || '';
        if (key === 'user-agent') return headers['user-agent'] || 'Wave15Test';
        if (key === 'x-forwarded-for') return headers['x-forwarded-for'] || '203.0.113.10';
        return '';
      },
    },
    async json() { return body; },
  };
}

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return body; },
  };
}

test('Wave 15 copy, tags, and form rules stay exact', async () => {
  const page = await fs.readFile('app/market-report/page.tsx', 'utf8');
  const form = await fs.readFile('components/MarketReportForm.tsx', 'utf8');
  const thanks = await fs.readFile('app/market-report/thanks/page.tsx', 'utf8');
  const footer = await fs.readFile('components/FooterInsidersSignup.tsx', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');
  const copy = [page, form, thanks, footer, INSIDERS_CONSENT].join('\n');
  assert.equal(copy.includes('\u2014'), false);
  assert.equal(copy.includes('\u2013'), false);
  assert.match(page, /Buy, Sell or Wait\? The Free Ontario Real Estate Report|The Free Ontario Real Estate Report/);
  assert.match(page, /Buy, Sell/);
  assert.match(form, /INSIDERS_CONSENT/);
  assert.equal(INSIDERS_CONSENT, 'Yes, email me the free report and PRIME Insiders, with market updates, listings, events and real estate news from PRIME Real Estate Brokerage. I can unsubscribe at any time.');
  assert.deepEqual(ALLOWED_TAGS, [
    'PI Region: Southwestern Ontario',
    'PI Region: Other Ontario',
    'PI Region: Elsewhere in Canada',
    'PI Watch: Homes',
    'PI Watch: Luxury',
    'PI Watch: Farms and Land',
    'PI Watch: Commercial',
    'PI Watch: Investment and Multi-family',
    'PI Source: Meta Ad Broad',
    'PI Source: Meta Ad Farms',
    'PI Source: Meta Ad Invest',
    'PI Source: Website Footer',
  ]);
  assert.deepEqual(tagsForSignup({ source: 'broad', region: 'southwestern', watch: ['homes', 'farms'] }), [
    'PI Region: Southwestern Ontario',
    'PI Watch: Homes',
    'PI Watch: Farms and Land',
    'PI Source: Meta Ad Broad',
  ]);
  assert.deepEqual(tagsForSignup({ source: 'other', region: 'elsewhere', watch: ['luxury'] }), [
    'PI Region: Elsewhere in Canada',
    'PI Watch: Luxury',
  ]);
  assert.deepEqual(tagsForSignup({ source: 'footer' }), ['PI Source: Website Footer']);
  const missing = validateInsidersSignup({ firstName: 'Ada', email: 'ada@example.com', consent: true, region: '', watch: [] });
  assert.equal(missing.ok, false);
  assert.equal(missing.errors.region, 'Please pick where you are looking.');
  assert.equal(missing.errors.watch, 'Please pick at least one.');
  assert.match(thanks, /latest\.pdf/);
  assert.match(thanks, /false/);
  assert.match(thanks, /Your report is ready/);
  assert.match(thanks, /We also emailed you a copy\. Watch for PRIME Insiders in your inbox\./);
  assert.match(thanks, /spam or promotions folder/);
  assert.equal(thanks.includes('confirm your address'), false);
  assert.equal(thanks.includes('One step left'), false);
  assert.match(page, /mr-hero-cover/);
  assert.match(page, /report-cover\.png/);
  assert.match(page, /mr-h1-line/);
  assert.match(form, new RegExp(OFFICE_LINE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(form, new RegExp(PHONE_DISPLAY));
  assert.match(footer, /footer-insiders-consent[\s\S]*button/);
  assert.match(preflight, /assertWave15/);
  assert.match(preflight, /PI Watch: Farms and Land/);
  assert.match(preflight, /market report consent is checked by default/);
  assert.match(preflight, /meta pixel init count/);
  assert.match(preflight, /Lead fired outside the thanks page/);
  const pdf = await fs.stat('public/market-report/latest.pdf');
  assert.ok(pdf.size > 1000);
});

test('Wave 15 review keeps only the exact office NAP and phone', async () => {
  assert.equal(OFFICE_LINE, '302-200 Villagewalk Boulevard, London, ON N5X 0A6');
  assert.equal(PHONE_DISPLAY, '519-473-9992');
  const forbidden = [
    ['N6G', ' 0W8'].join(''),
    ['N6G', '&nbsp;0W8'].join(''),
    ['Suite', ' 302'].join(''),
    ['Villagewalk', ' Blvd'].join(''),
    ['519', ' 473 9992'].join(''),
    ['519', '.473.9992'].join(''),
    ['519', '.473.992'].join(''),
    ['519', '&nbsp;473'].join(''),
  ];
  const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  const skip = /\.(png|jpe?g|webp|gif|pdf|woff2?|ico|pmtiles|otf|ttf|zip)$/i;
  const hits = [];
  for (const rel of tracked) {
    if (skip.test(rel)) continue;
    let text = '';
    try { text = await fs.readFile(rel, 'utf8'); } catch { continue; }
    for (const needle of forbidden) {
      if (text.includes(needle)) hits.push(rel + ' contains a nonstandard office NAP or phone');
    }
    if (text.includes('200 Villagewalk') && !text.includes(OFFICE_LINE) && !text.includes('302-200 Villagewalk Boulevard')) {
      hits.push(rel + ' uses an office street line without the unit prefix');
    }
  }
  assert.deepEqual(hits, []);
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const hand = await fs.readFile('app/insiders/hand-raise/page.tsx', 'utf8');
  const form = await fs.readFile('components/MarketReportForm.tsx', 'utf8');
  for (const source of [chrome, hand, form]) {
    assert.match(source, /302-200 Villagewalk Boulevard, London, ON N5X 0A6/);
  }
  assert.match(form, /519-473-9992/);
  assert.match(hand, /519-473-9992/);
  const cover = await fs.stat('public/market-report/report-cover.png');
  assert.ok(cover.size > 1000);
  assert.equal(path.basename('public/market-report/report-cover.png'), 'report-cover.png');
});

test('Wave 15 signup mocks Mailchimp and never logs an email', async () => {
  resetInsidersSignupState();
  const calls = [];
  const fetcher = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || 'GET', body: options.body || '' });
    if (String(url).includes('/interest-categories/79048/interests')) {
      return jsonResponse(200, { interests: [{ id: '64', name: 'PRIME Insiders' }] });
    }
    if (String(url).includes('/members/') && String(url).endsWith('/tags')) return jsonResponse(204, {});
    if (String(url).includes('/members/') && (options.method || 'GET') === 'GET') return jsonResponse(404, {});
    if (String(url).includes('/members/')) return jsonResponse(200, { id: 'ok', status: 'subscribed' });
    if (String(url).includes('graph.facebook.com')) return jsonResponse(200, { events_received: 1 });
    return jsonResponse(500, {});
  };
  const logs = [];
  const original = console.error;
  console.error = (...args) => { logs.push(args.join(' ')); };
  try {
    const result = await handleInsidersSignup(request({
      firstName: 'Ada',
      email: 'Ada.Wave15@Example.com',
      region: 'southwestern',
      watch: ['homes', 'investment'],
      consent: true,
      source: 'farms',
      eventId: 'evt-wave15',
      eventSourceUrl: 'https://www.primebrokerage.ca/market-report/',
    }), {
      env: {
        MAILCHIMP_API_KEY: 'test-key-us7',
        META_CAPI_ACCESS_TOKEN: 'test-token',
        NEXT_PUBLIC_META_PIXEL_ID: '733174257081095',
      },
      fetcher,
    });
    assert.equal(result.status, 200);
    assert.equal(result.body.ok, true);
    const put = calls.find(call => call.method === 'PUT');
    assert.ok(put);
    assert.match(put.url, /us7\.api\.mailchimp\.com\/3\.0\/lists\/664ecea680\/members\/[a-f0-9]{32}$/);
    const payload = JSON.parse(put.body);
    assert.equal(payload.status_if_new, 'subscribed');
    assert.equal(payload.merge_fields.FNAME, 'Ada');
    assert.deepEqual(payload.interests, { 64: true });
    assert.deepEqual(payload.marketing_permissions, [{ marketing_permission_id: '35737', enabled: true }]);
    assert.equal(payload.status, undefined);
    const tags = JSON.parse(calls.find(call => call.url.endsWith('/tags')).body).tags.map(tag => tag.name);
    assert.deepEqual(tags, [
      'PI Region: Southwestern Ontario',
      'PI Watch: Homes',
      'PI Watch: Investment and Multi-family',
      'PI Source: Meta Ad Farms',
    ]);
    const capi = calls.find(call => call.url.includes('graph.facebook.com'));
    assert.ok(capi);
    const event = JSON.parse(capi.body).data[0];
    assert.equal(event.event_name, 'Lead');
    assert.equal(event.event_id, 'evt-wave15');
    assert.equal(event.action_source, 'website');
    assert.equal(event.user_data.em[0].length, 64);
    assert.equal(JSON.stringify(calls).includes('Ada.Wave15@Example.com'), false);
    assert.equal(logs.join('\n').includes('Ada.Wave15@Example.com'), false);
    assert.equal(logs.join('\n').includes('ada.wave15@example.com'), false);
  } finally {
    console.error = original;
  }
});

test('Wave 15 keeps existing subscriber interests and skips Mailchimp when the key is unset', async () => {
  resetInsidersSignupState();
  const calls = [];
  const fetcher = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || 'GET', body: options.body || '' });
    if (String(url).includes('/interest-categories/79048/interests')) {
      return jsonResponse(200, { interests: [{ id: '64', name: 'PRIME Insiders' }] });
    }
    if (String(url).includes('/members/') && (options.method || 'GET') === 'GET') {
      return jsonResponse(200, { status: 'subscribed', merge_fields: { FNAME: 'Existing' }, interests: { other: true, 64: false } });
    }
    if (String(url).includes('/tags')) return jsonResponse(200, {});
    if (String(url).includes('/members/')) return jsonResponse(200, { status: 'subscribed' });
    return jsonResponse(500, {});
  };
  const kept = await handleInsidersSignup(request({
    firstName: 'New',
    email: 'existing@example.com',
    consent: true,
    source: 'footer',
  }), { env: { MAILCHIMP_API_KEY: 'test-key-us7' }, fetcher });
  assert.equal(kept.status, 200);
  const put = JSON.parse(calls.find(call => call.method === 'PUT').body);
  assert.equal(put.merge_fields, undefined);
  assert.deepEqual(put.interests, { 64: true });
  assert.equal(Object.prototype.hasOwnProperty.call(put.interests, 'other'), false);
  const tags = JSON.parse(calls.find(call => call.url.endsWith('/tags')).body).tags.map(tag => tag.name);
  assert.deepEqual(tags, ['PI Source: Website Footer']);

  resetInsidersSignupState();
  const logs = [];
  const original = console.error;
  console.error = (...args) => { logs.push(args.join(' ')); };
  try {
    const missing = await handleInsidersSignup(request({
      firstName: 'Ada',
      email: 'missing-key@example.com',
      region: 'elsewhere',
      watch: ['commercial'],
      consent: true,
      source: 'invest',
      eventId: 'evt-missing',
    }), { env: {}, fetcher: async () => { throw new Error('network'); } });
    assert.equal(missing.status, 503);
    assert.equal(missing.body.error, 'We could not save your signup. Please try again.');
    assert.equal(logs.join('\n').includes('missing-key@example.com'), false);
  } finally {
    console.error = original;
  }
});

test('Wave 15 resolves a Mailchimp interest id from the Insiders group instead of the embed option number', async () => {
  resetInsidersSignupState();
  const calls = [];
  const fetcher = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || 'GET', body: options.body || '' });
    if (String(url).includes('/interest-categories/79048/interests')) return jsonResponse(404, {});
    if (String(url).includes('/interest-categories?')) {
      return jsonResponse(200, { categories: [{ id: 'cathex01', title: 'PRIME Insiders' }] });
    }
    if (String(url).includes('/interest-categories/cathex01/interests')) {
      return jsonResponse(200, { interests: [{ id: 'a1b2c3d4e5', name: 'PRIME Insiders' }] });
    }
    if (String(url).includes('/members/') && String(url).endsWith('/tags')) return jsonResponse(204, {});
    if (String(url).includes('/members/') && (options.method || 'GET') === 'GET') return jsonResponse(404, {});
    if (String(url).includes('/members/')) return jsonResponse(200, { status: 'subscribed' });
    return jsonResponse(500, {});
  };
  const result = await handleInsidersSignup(request({
    firstName: 'Ada',
    email: 'hex@example.com',
    region: 'southwestern',
    watch: ['homes'],
    consent: true,
    utm_content: 'broad',
    eventId: 'evt-hex',
  }), { env: { MAILCHIMP_API_KEY: 'test-key-us7' }, fetcher });
  assert.equal(result.status, 200);
  const put = JSON.parse(calls.find(call => call.method === 'PUT').body);
  assert.deepEqual(put.interests, { a1b2c3d4e5: true });
  const tags = JSON.parse(calls.find(call => call.url.endsWith('/tags')).body).tags.map(tag => tag.name);
  assert.deepEqual(tags, [
    'PI Region: Southwestern Ontario',
    'PI Watch: Homes',
    'PI Source: Meta Ad Broad',
  ]);
});

test('Wave 15 honeypot, test mode, and hand raise qualification stay offline', async () => {
  resetInsidersSignupState();
  let called = 0;
  const honeypot = await handleInsidersSignup(request({
    firstName: 'Ada',
    email: 'bot@example.com',
    region: 'southwestern',
    watch: ['homes'],
    consent: true,
    company: 'spam',
    source: 'broad',
    eventId: 'evt-bot',
  }), { env: { MAILCHIMP_API_KEY: 'test-key-us7' }, fetcher: async () => { called += 1; return jsonResponse(500, {}); } });
  assert.equal(honeypot.status, 200);
  assert.equal(called, 0);

  const tested = await handleInsidersSignup(request({
    firstName: 'Ada',
    email: 'test-mode@example.com',
    region: 'southwestern',
    watch: ['homes'],
    consent: true,
    source: 'broad',
    eventId: 'evt-test',
  }), { env: { PRIME_TEST_MODE: '1', MAILCHIMP_API_KEY: 'test-key-us7' }, fetcher: async () => { called += 1; return jsonResponse(500, {}); } });
  assert.equal(tested.status, 200);
  assert.equal(tested.body.testOnly, true);
  assert.equal(called, 0);

  assert.equal(handRaiseQualifies({ request: 'none', timeline: '12+', propertyAddress: '' }), false);
  assert.equal(handRaiseQualifies({ request: 'talk', timeline: 'just-curious', propertyAddress: '' }), true);
  assert.equal(handRaiseQualifies({ request: 'none', timeline: '0-3', propertyAddress: '' }), true);
  const invalid = validateHandRaise({ name: 'A', email: 'bad', intents: [], timeline: '' });
  assert.equal(invalid.ok, false);
});
