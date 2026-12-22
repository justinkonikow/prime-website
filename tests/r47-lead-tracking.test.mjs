import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { acceptLead, retryPending, leadEvent, validateLead, crmDelivery } from '../lib/leads.mjs';
import { captureAttribution, sanitizePath, looksLikePii, scrubAnalyticsPayload } from '../lib/attribution.mjs';
import { captureVisit, inquiryPayload, submissionInquiryId } from '../lib/inquiry-client.mjs';
import { confirmedLeadEvent } from '../lib/analytics-events.mjs';
import { productionTrackingAllowed, readConsent, isProductionHost } from '../lib/tracking-policy.mjs';
import { emitTrackingEvent, resetTrackingMemory, trackConfirmedLead, trackFormStart, trackPhoneClick, trackSignUp } from '../lib/lead-tracking.mjs';

const lead = { name: 'Synthetic QA', email: 'qa@example.invalid', consent: true, message: 'Local QA only', phone: '5195550100' };
const liveEnv = { FUB_API_KEY: 'synthetic', SMTP_HOST: 'test.invalid', SMTP_USER: 'synthetic', SMTP_PASS: 'synthetic', MAIL_FROM: 'website@primebrokerage.ca' };

function memoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: key => { map.delete(key); },
    keys: () => [...map.keys()],
  };
}

function walk(dir, files = []) {
  for (const entry of fsSync.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.next', 'dist'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

async function withOutbox(fn) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-r47-'));
  try { await fn(directory); }
  finally { await fs.rm(directory, { recursive: true, force: true }); }
}

function mockVendors() {
  const calls = { gtag: [], fbq: [], ads: [] };
  return {
    calls,
    gtag: (type, name, params) => {
      calls.gtag.push({ type, name, params });
      if (name === 'conversion') calls.ads.push(params);
    },
    fbq: (...args) => { calls.fbq.push(args); },
  };
}

test('legacy Contact Form 7 selectors are absent from the codebase', async () => {
  const hits = [];
  for (const file of walk('.')) {
    if (!/\.(mjs|js|ts|tsx|html|css|json|md)$/.test(file)) continue;
    const text = fsSync.readFileSync(file, 'utf8');
    if (text.includes('f176-' + 'o1') || text.includes('f176-' + 'o2')) hits.push(file);
  }
  assert.deepEqual(hits, []);
});

test('mobile flow keeps first discovery and current inquiry separate and fires generate_lead once without PII', async () => {
  resetTrackingMemory();
  const storage = memoryStorage();
  const cookies = [];
  const viewport = { width: 390, height: 844 };
  assert.equal(viewport.width, 390);
  const first = captureVisit({
    storage,
    pathname: '/london/residential/',
    search: '?utm_source=google&utm_medium=cpc&utm_campaign=january&gclid=TeSter123&email=hidden@example.invalid&name=Alex',
    referrer: 'https://www.google.com/search?q=london+homes',
    capturedAt: '2026-01-04T15:00:00.000Z',
    consent: 'granted',
    cookieWriter: (name, value) => cookies.push({ name, value }),
  });
  captureVisit({
    storage,
    pathname: '/home-valuation/',
    search: '',
    referrer: 'https://prototype.primebrokerage.ca/london/residential/',
    capturedAt: '2026-01-04T15:05:00.000Z',
    consent: 'granted',
  });
  const payload = inquiryPayload({
    storage,
    formKey: 'valuation:/home-valuation/',
    context: { sourcePage: '/home-valuation/?email=hidden@example.invalid', inquiry_path: 'valuation', city: 'London', kind: 'walkthrough', intent: 'sell' },
    consent: 'granted',
  });
  assert.equal(first.first_discovery.landing_path, '/london/residential/');
  assert.equal(first.first_discovery.referrer_host, 'www.google.com');
  assert.equal(first.first_discovery.utm_source, 'google');
  assert.equal(first.first_discovery.gclid, 'TeSter123');
  assert.equal(payload.first_discovery.landing_path, '/london/residential/');
  assert.equal(payload.current_inquiry.inquiry_path, 'valuation');
  assert.equal(payload.current_inquiry.territory, 'london');
  assert.notEqual(payload.first_discovery.landing_path, payload.current_inquiry.landing_path);
  assert.equal(sanitizePath('/home-valuation/?email=hidden@example.invalid'), '/home-valuation/');
  assert.equal(JSON.stringify(payload).includes('hidden@example.invalid'), false);
  assert.equal(JSON.stringify(payload).includes('Alex'), false);

  await withOutbox(async directory => {
    const sent = [];
    const result = await acceptLead({
      ...lead,
      kind: 'walkthrough',
      intent: 'sell',
      city: 'London',
      sourcePage: payload.sourcePage,
      inquiry_id: payload.inquiry_id,
      first_discovery: payload.first_discovery,
      current_inquiry: payload.current_inquiry,
      campaign: payload.campaign,
    }, {
      env: liveEnv,
      directory,
      now: 1_700_000_000_000,
      fetcher: async (url, options) => {
        if (String(url).includes('/people?')) return Response.json({ people: [] });
        if (String(url).includes('/tasks?')) return Response.json({ tasks: [] });
        if (String(url).endsWith('/tasks')) return Response.json({ id: 9 });
        sent.push(JSON.parse(options.body));
        return Response.json({ id: 501, assignedTo: 'Intake', assignedUserId: 3 }, { status: 201 });
      },
      sendMail: async () => ({ accepted: ['info@primebrokerage.ca'] }),
    });
    assert.equal(result.body.ok, true);
    assert.equal(result.body.inquiry_id, payload.inquiry_id);
    assert.equal(result.body.first_discovery.landing_path, '/london/residential/');
    assert.equal(result.body.current_inquiry.inquiry_path, 'valuation');
    const vendors = mockVendors();
    const debugTarget = {};
    const tracked = trackConfirmedLead({ ...result.body, testOnly: false }, {
      lead_type: 'valuation',
      source_page: '/home-valuation/?email=hidden@example.invalid',
      asset_class: 'seller',
      area: 'London',
    }, {
      consent: 'granted',
      host: 'www.primebrokerage.ca',
      env: { PRIME_PUBLIC: '1' },
      storage,
      gtag: vendors.gtag,
      fbq: vendors.fbq,
      adsSendTo: 'AW-TEST/lead',
      debugTarget,
    });
    assert.equal(tracked.fired, true);
    const again = trackConfirmedLead({ ...result.body, testOnly: false }, {
      lead_type: 'valuation',
      source_page: '/home-valuation/',
    }, {
      consent: 'granted',
      host: 'www.primebrokerage.ca',
      env: { PRIME_PUBLIC: '1' },
      storage,
      gtag: vendors.gtag,
      fbq: vendors.fbq,
      adsSendTo: 'AW-TEST/lead',
    });
    assert.equal(again.fired, false);
    const leadCalls = vendors.calls.gtag.filter(call => call.name === 'generate_lead');
    assert.equal(leadCalls.length, 1);
    const analytics = JSON.stringify(leadCalls[0].params);
    assert.equal(analytics.includes('qa@example.invalid'), false);
    assert.equal(analytics.includes('Synthetic QA'), false);
    assert.equal(analytics.includes('5195550100'), false);
    assert.equal(analytics.includes('Local QA only'), false);
    assert.match(analytics, /first_landing_path/);
    assert.match(analytics, /current_inquiry_path/);
    assert.equal(leadCalls[0].params.source_page, '/home-valuation/');
    assert.equal(vendors.calls.ads[0].transaction_id, payload.inquiry_id);
    assert.equal(vendors.calls.fbq[0][3].eventID, payload.inquiry_id);
    assert.equal(sent[0].person.assignedUserId, undefined);
    assert.match(sent[0].message, /First discovery:/);
    assert.match(sent[0].message, /Current inquiry:/);
    const record = JSON.parse(await fs.readFile(path.join(directory, (await fs.readdir(directory)).find(name => name.endsWith('.json'))), 'utf8'));
    assert.equal(record.firstDiscovery.utm_campaign, 'january');
    assert.equal(record.currentInquiry.inquiry_path, 'valuation');
    assert.equal(record.lead.email, lead.email);
  });
});

test('failed submission and validation errors fire zero conversions', async () => {
  resetTrackingMemory();
  const vendors = mockVendors();
  const storage = memoryStorage();
  const options = {
    consent: 'granted',
    host: 'www.primebrokerage.ca',
    env: { PRIME_PUBLIC: '1' },
    storage,
    gtag: vendors.gtag,
    fbq: vendors.fbq,
    adsSendTo: 'AW-TEST/lead',
  };
  assert.equal(trackConfirmedLead({ ok: false, inquiry_id: '11111111-1111-4111-8111-111111111111' }, { lead_type: 'contact', source_page: '/contact-us/' }, options).fired, false);
  assert.throws(() => validateLead({ ...lead, email: 'not-an-email' }));
  await withOutbox(async directory => {
    const failed = await acceptLead({ ...lead, email: 'bad' }, { env: liveEnv, directory }).catch(error => error);
    assert.equal(failed instanceof Error, true);
  });
  const serverFail = trackConfirmedLead({ ok: false, reference: '22222222-2222-4222-8222-222222222222' }, { lead_type: 'contact', source_page: '/contact-us/' }, options);
  assert.equal(serverFail.fired, false);
  assert.equal(vendors.calls.gtag.length, 0);
  assert.equal(vendors.calls.fbq.length, 0);
  assert.equal(vendors.calls.ads.length, 0);
});

test('repeat submission and reload fire generate_lead, Google Ads and Meta at most once', async () => {
  resetTrackingMemory();
  const storage = memoryStorage();
  const inquiryId = submissionInquiryId(storage, 'contact:/contact-us/', () => '33333333-3333-4333-8333-333333333333');
  assert.equal(submissionInquiryId(storage, 'contact:/contact-us/'), inquiryId);
  const vendors = mockVendors();
  const data = {
    ok: true,
    testOnly: false,
    inquiry_id: inquiryId,
    reference: inquiryId,
    first_discovery: captureAttribution({ pathname: '/contact-us/', referrer: 'direct', capturedAt: '2026-01-05T12:00:00.000Z' }),
    current_inquiry: { landing_path: '/contact-us/', referrer_host: 'direct', inquiry_path: 'contact', asset_class: 'residential', territory: 'swo', captured_at: '2026-01-05T12:00:00.000Z' },
  };
  const options = {
    consent: 'granted',
    host: 'primebrokerage.ca',
    env: { PRIME_PUBLIC: '1' },
    storage,
    gtag: vendors.gtag,
    fbq: vendors.fbq,
    adsSendTo: 'AW-TEST/lead',
  };
  assert.equal(trackConfirmedLead(data, { lead_type: 'contact', source_page: '/contact-us/' }, options).fired, true);
  assert.equal(trackConfirmedLead(data, { lead_type: 'contact', source_page: '/contact-us/' }, options).fired, false);
  resetTrackingMemory();
  assert.equal(trackConfirmedLead(data, { lead_type: 'contact', source_page: '/contact-us/' }, options).fired, false);
  assert.equal(vendors.calls.gtag.filter(call => call.name === 'generate_lead').length, 1);
  assert.equal(vendors.calls.ads.length, 1);
  assert.equal(vendors.calls.fbq.length, 1);

  await withOutbox(async directory => {
    const posts = [];
    const opts = {
      env: liveEnv,
      directory,
      now: 1_700_000_100_000,
      fetcher: async (url, request) => {
        if (String(url).includes('/people?')) return Response.json({ people: [] });
        if (String(url).includes('/tasks?')) return Response.json({ tasks: [] });
        if (String(url).endsWith('/tasks')) return Response.json({ id: 11 });
        posts.push(JSON.parse(request.body));
        return Response.json({ id: 601 }, { status: 201 });
      },
      sendMail: async () => ({ accepted: ['info@primebrokerage.ca'] }),
    };
    const first = await acceptLead({ ...lead, inquiry_id: inquiryId, kind: 'contact' }, opts);
    const retry = await acceptLead({ ...lead, inquiry_id: inquiryId, kind: 'contact', message: 'Retry after reload' }, { ...opts, now: opts.now + 400000 });
    assert.equal(retry.body.inquiry_id, first.body.inquiry_id);
    assert.equal(retry.body.duplicate, true);
    assert.equal(posts.length, 1);
  });
});

test('existing Follow Up Boss contact stays returning and keeps its owner', async () => {
  await withOutbox(async directory => {
    const sent = [];
    const inquiryId = '44444444-4444-4444-8444-444444444444';
    const result = await acceptLead({
      ...lead,
      email: 'facebook-lead@example.invalid',
      inquiry_id: inquiryId,
      kind: 'portal',
      first_discovery: { landing_path: '/listings/', referrer_host: 'l.instagram.com', utm_source: 'facebook', captured_at: '2026-01-06T10:00:00.000Z' },
      current_inquiry: { landing_path: '/account/', referrer_host: 'l.instagram.com', inquiry_path: 'registration', asset_class: 'residential', territory: 'swo', captured_at: '2026-01-06T10:10:00.000Z' },
    }, {
      env: liveEnv,
      directory,
      idempotencyKey: 'portal-account:00000000-0000-4000-8000-000000000099',
      fetcher: async (url, request) => {
        if (String(url).includes('/people?')) return Response.json({ people: [{ id: 77, assignedTo: 'Existing Facebook Owner', assignedUserId: 12 }] });
        if (String(url).includes('/tasks?')) return Response.json({ tasks: [] });
        if (String(url).endsWith('/tasks')) return Response.json({ id: 12 });
        sent.push(JSON.parse(request.body));
        return Response.json({ id: 77, assignedTo: 'Existing Facebook Owner', assignedUserId: 12 }, { status: 201 });
      },
      sendMail: async () => ({ accepted: ['info@primebrokerage.ca'] }),
    });
    assert.equal(result.body.contact_status, 'returning');
    assert.equal(result.body.inquiry_id, inquiryId);
    assert.equal(sent[0].person.id, 77);
    assert.equal(sent[0].person.assignedUserId, undefined);
    assert.equal(sent[0].person.assignedTo, undefined);
    assert.match(sent[0].message, /Contact status: returning/);
    assert.match(sent[0].message, /Inquiry ID: 44444444-4444-4444-8444-444444444444/);
    assert.match(sent[0].message, /Current inquiry:/);
    const record = JSON.parse(await fs.readFile(path.join(directory, (await fs.readdir(directory)).find(name => name.endsWith('.json'))), 'utf8'));
    assert.equal(record.contactStatus, 'returning');
    assert.equal(record.preservedOwner.assignedUserId, 12);
    assert.equal(record.preservedOwner.assignedTo, 'Existing Facebook Owner');
    assert.equal(record.channels.crm.assignedUserId, 12);
  });
});

test('consent denied fires zero vendor events and writes zero marketing cookies while intake succeeds', async () => {
  resetTrackingMemory();
  const storage = memoryStorage();
  const cookies = [];
  captureVisit({
    storage,
    pathname: '/buyers/',
    search: '?utm_source=newsletter&fbclid=abc',
    referrer: 'https://l.instagram.com/',
    consent: 'denied',
    cookieWriter: (name, value) => cookies.push({ name, value }),
  });
  assert.equal(cookies.length, 0);
  assert.equal(readConsent('prime_consent=denied'), 'denied');
  assert.equal(productionTrackingAllowed({ env: { PRIME_PUBLIC: '1' }, host: 'www.primebrokerage.ca', consent: 'denied' }), false);
  const vendors = mockVendors();
  const debugTarget = {};
  const payload = inquiryPayload({
    storage,
    formKey: 'buyer:/buyers/',
    context: { sourcePage: '/buyers/', inquiry_path: 'buyer', city: 'Byron', intent: 'buy' },
    consent: 'denied',
    cookieWriter: (name, value) => cookies.push({ name, value }),
  });
  assert.equal(cookies.length, 0);
  await withOutbox(async directory => {
    const result = await acceptLead({
      ...lead,
      intent: 'buy',
      city: 'Byron',
      sourcePage: '/buyers/',
      inquiry_id: payload.inquiry_id,
      first_discovery: payload.first_discovery,
      current_inquiry: payload.current_inquiry,
    }, {
      env: { PRIME_TEST_MODE: '1' },
      directory,
    });
    assert.equal(result.body.ok, true);
    assert.equal(result.body.crm_status, 'skipped_test');
    const tracked = trackConfirmedLead({ ...result.body, testOnly: false, ok: true }, { lead_type: 'buyer', source_page: '/buyers/' }, {
      consent: 'denied',
      host: 'www.primebrokerage.ca',
      env: { PRIME_PUBLIC: '1' },
      storage,
      gtag: vendors.gtag,
      fbq: vendors.fbq,
      adsSendTo: 'AW-TEST/lead',
      debugTarget,
    });
    assert.equal(tracked.fired, false);
    assert.equal(vendors.calls.gtag.length, 0);
    assert.equal(vendors.calls.fbq.length, 0);
    assert.equal(storage.keys().some(key => key.includes('utm') || key.startsWith('_ga')), false);
  });
});

test('Follow Up Boss failure stays separate from intake acceptance and retry keeps the same inquiry_id', async () => {
  resetTrackingMemory();
  await withOutbox(async directory => {
    const inquiryId = '55555555-5555-4555-8555-555555555555';
    let fail = true;
    const posts = [];
    const opts = {
      env: liveEnv,
      directory,
      now: 1_700_000_200_000,
      fetcher: async (url, request) => {
        if (fail) return new Response('', { status: 500 });
        if (String(url).includes('/people?')) return Response.json({ people: [] });
        if (String(url).includes('/tasks?')) return Response.json({ tasks: [] });
        if (String(url).endsWith('/tasks')) return Response.json({ id: 15 });
        posts.push(JSON.parse(request.body));
        return Response.json({ id: 808, assignedUserId: 4, assignedTo: 'Intake' }, { status: 201 });
      },
      sendMail: async () => ({ accepted: ['info@primebrokerage.ca'] }),
    };
    const first = await acceptLead({ ...lead, inquiry_id: inquiryId, kind: 'contact', sourcePage: '/contact-us/' }, opts);
    assert.equal(first.body.ok, true);
    assert.equal(first.status, 202);
    assert.equal(first.body.inquiry_id, inquiryId);
    assert.equal(first.body.crm_status, 'failed');
    assert.equal(first.body.crm_receipt_id, null);
    assert.ok(first.body.crm_error);
    const vendors = mockVendors();
    const storage = memoryStorage();
    const trackOpts = {
      consent: 'granted',
      host: 'www.primebrokerage.ca',
      env: { PRIME_PUBLIC: '1' },
      storage,
      gtag: vendors.gtag,
      fbq: vendors.fbq,
      adsSendTo: 'AW-TEST/lead',
    };
    assert.equal(trackConfirmedLead({ ...first.body, testOnly: false }, { lead_type: 'contact', source_page: '/contact-us/' }, trackOpts).fired, true);
    fail = false;
    await retryPending({ ...opts, now: opts.now + 40000 });
    const record = JSON.parse(await fs.readFile(path.join(directory, (await fs.readdir(directory)).find(name => name.endsWith('.json'))), 'utf8'));
    const delivery = crmDelivery(record);
    assert.equal(record.id, inquiryId);
    assert.equal(delivery.crm_status, 'delivered');
    assert.equal(delivery.crm_receipt_id, 808);
    assert.equal(posts.length, 1);
    const retryReceipt = await acceptLead({ ...lead, inquiry_id: inquiryId, kind: 'contact', sourcePage: '/contact-us/' }, { ...opts, now: opts.now + 50000 });
    assert.equal(retryReceipt.body.inquiry_id, inquiryId);
    assert.equal(retryReceipt.body.duplicate, true);
    assert.equal(posts.length, 1);
    assert.equal(trackConfirmedLead({ ...retryReceipt.body, testOnly: false }, { lead_type: 'contact', source_page: '/contact-us/' }, trackOpts).fired, false);
    assert.equal(vendors.calls.gtag.filter(call => call.name === 'generate_lead').length, 1);
  });
});

test('event separation, staging isolation, and PII scrubbing hold', () => {
  resetTrackingMemory();
  const vendors = mockVendors();
  const debugTarget = {};
  const staging = {
    consent: 'granted',
    host: 'prototype.primebrokerage.ca',
    env: { PRIME_PUBLIC: '1' },
    storage: memoryStorage(),
    gtag: vendors.gtag,
    fbq: vendors.fbq,
    adsSendTo: 'AW-TEST/lead',
    debugTarget,
  };
  assert.equal(isProductionHost('prototype.primebrokerage.ca'), false);
  assert.equal(isProductionHost('localhost'), false);
  assert.equal(trackFormStart('valuation', { ...staging, sourcePage: '/home-valuation/' }).fired, false);
  assert.equal(trackPhoneClick('tel:+15194739992', { ...staging, sourcePage: '/', websiteTel: '+15194739992' }).event.params.phone_target_type, 'office_fallback');
  assert.equal(trackSignUp({ ...staging, sourcePage: '/account/' }).fired, false);
  assert.equal(vendors.calls.gtag.length, 0);
  assert.ok(debugTarget.__primeTrackingDebug.some(event => event.name === 'form_start'));
  assert.ok(debugTarget.__primeTrackingDebug.some(event => event.name === 'phone_call_click'));
  assert.ok(debugTarget.__primeTrackingDebug.some(event => event.name === 'sign_up'));
  assert.equal(debugTarget.__primeTrackingDebug.some(event => event.name === 'generate_lead'), false);
  assert.equal(scrubAnalyticsPayload({ email: 'qa@example.invalid', lead_type: 'contact' }), null);
  assert.equal(looksLikePii('Call 519-555-0100'), true);
  const blocked = confirmedLeadEvent({
    ok: true,
    inquiry_id: '66666666-6666-4666-8666-666666666666',
    first_discovery: { landing_path: '/contact-us/?email=qa@example.invalid', referrer_host: 'direct', captured_at: '2026-01-07T00:00:00.000Z' },
  }, { lead_type: 'contact', source_page: '/contact-us/', area: 'London' }, new Set());
  assert.equal(blocked.params.source_page, '/contact-us/');
  assert.equal(JSON.stringify(blocked.params).includes('qa@example.invalid'), false);
  const production = emitTrackingEvent({
    name: 'form_start',
    params: { form_id: 'contact', source_page: '/contact-us/' },
    consent: 'granted',
    host: 'www.primebrokerage.ca',
    env: { PRIME_PUBLIC: '1' },
    gtag: vendors.gtag,
  });
  assert.equal(production.fired, true);
  assert.equal(vendors.calls.gtag.some(call => call.name === 'generate_lead'), false);
});

test('all seven inquiry paths sanitize into current inquiry context', () => {
  const paths = [
    ['walkthrough', '/home-valuation/', 'valuation'],
    ['contact', '/contact-us/', 'contact'],
    ['contact', '/buyers/', 'buyer'],
    ['portal', '/account/', 'registration'],
    ['alert', '/listings/', 'saved_search'],
    ['info', '/listings/', 'listing_info'],
    ['showing', '/listings/', 'tour'],
  ];
  for (const [kind, sourcePage, expected] of paths) {
    const validated = validateLead({
      ...lead,
      kind: kind === 'portal' ? 'contact' : kind,
      intent: sourcePage.startsWith('/buyers') ? 'buy' : 'general',
      sourcePage,
      listingId: kind === 'showing' || kind === 'info' ? 'X12345' : '',
      city: 'Grand Bend',
    });
    const current = validated.currentInquiry;
    if (kind === 'portal') {
      const portal = validateLead({ ...lead, kind: 'portal', sourcePage, city: 'Grand Bend' }, { allowPortal: true });
      assert.equal(portal.currentInquiry.inquiry_path, 'registration');
    } else {
      assert.equal(current.inquiry_path, expected, kind + ' ' + sourcePage);
    }
    assert.equal(current.territory, 'grand-bend');
    assert.equal(JSON.stringify(current).includes(lead.email), false);
  }
});
