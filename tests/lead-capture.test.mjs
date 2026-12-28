import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { appRedirects, isPublicListingKey, listingAreaFallback, lookupRedirect, nextRedirects } from '../lib/seo-catalog.mjs';
import { classifyAssetClass, specialistArea, INTAKE_EMAIL } from '../lib/specialist-routing.mjs';
import { leadMeasurement } from '../lib/lead-events.mjs';
import { routeLead, validateLead, leadEvent, notification } from '../lib/leads.mjs';
import { saveAlert } from '../lib/alerts.mjs';
import { listingMediaRequestUrl, publicPhotoUrls } from '../lib/active-listings.mjs';

test('internal redirects stay on the request host and listing keys still render', () => {
  for (const rule of nextRedirects()) {
    assert.equal(rule.destination.startsWith('/'), true, rule.source);
    assert.equal(rule.destination.includes('primebrokerage.ca'), false, rule.source);
  }
  assert.equal(lookupRedirect('/agents'), null);
  assert.equal(lookupRedirect('/agents/justin-konikow'), '/our-team/justin-konikow/');
  assert.equal(lookupRedirect('/agents/amanda-pittao'), '/our-team/');
  assert.equal(lookupRedirect('/communities/exeter'), '/exeter/');
  assert.equal(lookupRedirect('/listings/W1234567'), null);
  assert.equal(isPublicListingKey('W1234567'), true);
  assert.equal(lookupRedirect('/listings/10224-lakeview-avenue'), '/grand-bend/waterfront/');
  assert.equal(listingAreaFallback('/listings/10224-lakeview-avenue'), '/grand-bend/waterfront/');
  assert.equal(appRedirects().some(rule => rule.source === '/listings/:slug'), false);
  assert.equal(nextRedirects().some(rule => rule.source === '/listings/:slug'), true);
});

test('middleware redirects path aliases with the request origin', async () => {
  const source = await fs.readFile('middleware.ts', 'utf8');
  assert.match(source, /getRequestOrigin\(request\) \+ destination/);
  assert.doesNotMatch(source, /SITE \+ destination/);
  const agents = await fs.readFile('app/agents/page.tsx', 'utf8');
  assert.match(agents, /Agent directory/);
  assert.match(agents, /\/agents\/' \+ agent\.slug/);
  assert.doesNotMatch(agents, /TeamGrid/);
});

test('website leads keep triage labels and do not assign an agent', () => {
  for (const assetClass of ['residential', 'waterfront', 'commercial', 'luxury', 'new_development', 'farms_land', 'seller']) {
    const card = specialistArea(assetClass);
    assert.equal(card.email, INTAKE_EMAIL);
    assert.equal(card.contact.includes('PRIME'), true);
    assert.equal(JSON.stringify(card).includes('Ryan'), false);
    assert.equal(JSON.stringify(card).includes('Alex'), false);
  }
  assert.equal(specialistArea('farms_land').contact, 'A PRIME farm and land specialist');
  assert.equal(specialistArea('residential').contact, 'The PRIME team');
  const farm = validateLead({ name: 'Synthetic QA', email: 'qa@example.invalid', consent: true, asset: 'farm', city: 'Exeter', sourcePage: '/farms/' });
  const farmRoute = routeLead(farm);
  assert.equal(farmRoute.intake, INTAKE_EMAIL);
  assert.equal(farmRoute.owner, undefined);
  assert.ok(farmRoute.tags.includes('PRIME-Web:Class:farms_land'));
  assert.ok(farmRoute.tags.includes('PRIME-Web:Area:exeter'));
  assert.ok(farmRoute.tags.includes('PRIME-Web:Inquiry:contact'));
  assert.ok(farmRoute.tags.includes('PRIME-Web:Source:farms'));
  assert.equal(farmRoute.tags.some(tag => tag.startsWith('PRIME-Web:Specialist')), false);
  const seller = validateLead({ name: 'Synthetic QA', email: 'qa@example.invalid', consent: true, kind: 'walkthrough', city: 'London', sourcePage: '/home-valuation/' });
  assert.equal(routeLead(seller).owner, undefined);
  assert.ok(routeLead(seller).tags.includes('PRIME-Web:Class:seller'));
  assert.ok(routeLead(seller).tags.includes('PRIME-Web:Area:london'));
  assert.ok(routeLead(seller).tags.includes('PRIME-Web:Source:home-valuation'));
  assert.ok(routeLead(seller).tags.includes('PRIME-Web:Inquiry:walkthrough'));
  const shore = validateLead({ name: 'Synthetic QA', email: 'qa@example.invalid', consent: true, assetClass: 'waterfront', city: 'Bayfield', sourcePage: '/waterfront/' });
  assert.equal(routeLead(shore).owner, undefined);
  assert.ok(routeLead(shore).tags.includes('PRIME-Web:Class:waterfront'));
  assert.equal(classifyAssetClass({ kind: 'recruiting', asset: 'farm' }), 'residential');
  const recruiting = routeLead(validateLead({ name: 'Synthetic QA', email: 'qa@example.invalid', consent: true, kind: 'recruiting', asset: 'farm' }));
  assert.equal(recruiting.owner, undefined);
  assert.ok(recruiting.tags.includes('PRIME-Web:Recruiting'));
});

test('alert sign-up stores an email without an account and the measurement log stays aggregate', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-alerts-'));
  const secret = 'LISTING-KEY-SECRET-99';
  try {
    const lead = validateLead({ email: 'subscriber@example.invalid', consent: true, kind: 'alert', city: 'Byron', message: 'Byron homes', frequency: 'weekly', sourcePage: '/alerts/' });
    assert.equal(lead.name, 'PRIME subscriber');
    assert.equal(lead.frequency, 'weekly_summary');
    const watch = validateLead({
      name: 'Synthetic QA',
      email: 'qa@example.invalid',
      consent: true,
      kind: 'alert',
      city: 'Huron County',
      assetClass: 'farms_land',
      frequency: 'as_they_come',
      minPrice: '400000',
      maxPrice: '900000',
      beds: '3',
      acreage: '50',
      sourcePage: '/areas/huron-county-farms/',
    });
    const watchRoute = routeLead(watch);
    assert.equal(watchRoute.owner, undefined);
    assert.equal(watch.assignedTo, undefined);
    assert.ok(watchRoute.tags.includes('PRIME-Web:Watch:as-they-come-up'));
    assert.ok(watchRoute.tags.includes('PRIME-Web:Price:400000-900000'));
    assert.ok(watchRoute.tags.includes('PRIME-Web:Beds:3'));
    assert.ok(watchRoute.tags.includes('PRIME-Web:Acreage:50'));
    assert.equal(watchRoute.tags.some(tag => tag.startsWith('PRIME-Web:Alert')), false);
    const note = leadEvent(watch).message;
    assert.match(note, /Preference: As they come up/);
    assert.match(note, /Price range: 400000 to 900000/);
    assert.match(note, /Bedrooms: 3/);
    assert.match(note, /Acreage: 50/);
    assert.match(note, /area: Huron County/);
    assert.match(note, /Asset class: farms_land/);
    assert.match(note, /Source page: \/areas\/huron-county-farms\//);
    const mail = notification({ id: 'synthetic-watch', lead: watch, channels: { crm: { done: false } }, newsletterRequest: false }, { MAIL_FROM: 'website@primebrokerage.ca' });
    assert.equal(mail.to, 'info@primebrokerage.ca');
    assert.match(mail.text, /Preference: As they come up/);
    assert.match(mail.text, /Price range: 400000 to 900000/);
    assert.match(mail.text, /Bedrooms: 3/);
    assert.match(mail.text, /Acreage: 50/);
    assert.match(mail.text, /Asset class: farms_land/);
    assert.match(mail.text, /Area: Huron County/);
    assert.match(mail.text, /Page: \/areas\/huron-county-farms\//);
    assert.doesNotMatch(mail.text, /assignedTo|assignedUserId/);
    const event = leadMeasurement({ ...lead, listingId: secret, listingAddr: '1 Secret Street', propertyAddress: '1 Secret Street' });
    assert.equal(event.type, 'watch_request');
    assert.equal(JSON.stringify(event).includes(secret), false);
    assert.equal(JSON.stringify(event).includes('Secret Street'), false);
    assert.equal(event.area, 'Byron');
    assert.equal(event.intake, 'info@primebrokerage.ca');
    assert.equal(JSON.stringify(event).includes('Alex'), false);
    const saved = await saveAlert({
      email: 'subscriber@example.invalid',
      consent: true,
      city: 'Byron',
      message: 'Byron homes',
      frequency: 'weekly',
      alertKind: 'saved_search',
      sourcePage: '/alerts/',
      listingId: secret,
    }, {
      directory,
      env: { PRIME_TEST_MODE: '1', FUB_API_KEY: 'synthetic', SMTP_HOST: 'test.invalid', SMTP_USER: 'synthetic', SMTP_PASS: 'synthetic', MAIL_FROM: 'website@primebrokerage.ca' },
      fetcher: async () => Response.json({ people: [] }),
      sendMail: async () => ({ accepted: ['info@primebrokerage.ca'] }),
    });
    assert.equal(saved.body.stored, true);
    assert.equal(saved.body.recurringEmail, false);
    const log = await fs.readFile(path.join(directory, 'lead-events.jsonl'), 'utf8');
    assert.equal(log.includes(secret), false);
    assert.match(log, /watch_request/);
    const alerts = await fs.readdir(path.join(directory, 'alerts'));
    assert.equal(alerts.length, 1);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('listing media urls stay encoded and drop unsafe photo values', () => {
  const url = listingMediaRequestUrl('W1234567');
  assert.equal(url.includes('+'), false);
  assert.match(url, /\$filter=/);
  assert.match(url, /\$expand=/);
  assert.doesNotMatch(url, /%24filter|%24expand|%24select=ListingKey|%24top=1/);
  assert.deepEqual(publicPhotoUrls([
    { MediaURL: 'https://cdn.example/photo.jpg' },
    { MediaURL: 'http://cdn.example/photo.jpg' },
    { MediaURL: 'https://cdn.example/a b.jpg' },
  ]), ['https://cdn.example/photo.jpg']);
});

test('lead capture pages keep the promise, the review copy, and the compliance lines', async () => {
  const valuation = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  assert.match(valuation, /VALUE_RANGE_PROMISE/);
  assert.match(valuation, /Rural lot without a street address/);
  assert.match(valuation, /Step/);
  const pilots = await Promise.all([
    fs.readFile('components/pilots/byron.tsx', 'utf8'),
    fs.readFile('app/waterfront/page.tsx', 'utf8'),
    fs.readFile('components/pilots/huron-county-farms.tsx', 'utf8'),
  ]);
  const pilot = await fs.readFile('components/AreaPilot.tsx', 'utf8');
  assert.match(pilot, /copyApproved && guide/);
  assert.doesNotMatch(pilot, /Draft for Justin|copy-placeholder/);
  assert.match(await fs.readFile('app/layout.tsx', 'utf8'), /LegalFinePrint/);
  assert.doesNotMatch(pilots.join('\n') + pilot, /average price|median|days on market|Brucefield|Driftwood|Pinetree|HULS/i);
  assert.doesNotMatch(pilots.join('\n') + pilot, /routing table|Ryan McLean|mailto:ryan@|mailto:alex@|PRIME intake|does not borrow|stand-in|This count is not available|filters were not/i);
  assert.match(pilot, /specialist\.email/);
  assert.match(pilots.join('\n'), /the PRIME team|a PRIME farm and land specialist/i);
  assert.match(pilots[2], /Ask PRIME to watch this/);
  assert.match(pilots[0], /Byron homes for sale: village feel, London address/);
  assert.match(pilots[1], /Lambton Shores/);
  assert.match(pilots[1], /Bluewater/);
  assert.doesNotMatch(pilots.join('\n'), /Draft for Justin|displayable active|connected feed|community hub page/);
  const listings = await fs.readFile('app/listings/page.tsx', 'utf8');
  assert.match(listings, /offFeed/);
  assert.match(listings, /reason: 'kept'/);
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  assert.match(browser, /We kept this search as you set it/);
  assert.match(browser, /Widen this search/);
  assert.doesNotMatch(browser, /Nothing was widened|filters were not/i);
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  assert.match(chrome, /Log in \/ Create account/);
  assert.match(chrome, /My account/);
  assert.doesNotMatch(chrome, /Free account/);
  assert.match(chrome, /\['Watch a search', '\/alerts'\]/);
  const home = await fs.readFile('app/page.tsx', 'utf8');
  assert.doesNotMatch(home, /For buyers/);
  assert.doesNotMatch(home, /Ask PRIME to watch this/);
  assert.match(home, /\/commercial\//);
  assert.match(home, /\/farms\//);
  assert.match(home, /\/waterfront\//);
  assert.doesNotMatch(home, /asset=commercial|asset=farm|asset=recreational/);
  const detail = await fs.readFile('app/listings/[key]/page.tsx', 'utf8');
  assert.match(detail, /ListingDetailView/);
  const detailView = await fs.readFile('components/ListingDetailView.tsx', 'utf8');
  assert.match(detail, /ListingDetailView/);
  assert.match(detailView, /Similar Homes/);
  assert.match(detail, /fetchListingPhotos/);
});
