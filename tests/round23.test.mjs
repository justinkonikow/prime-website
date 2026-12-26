import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { activeListingQuery, filterNumber, getActiveResidentialListing, listingEntityRequestUrl, searchActiveResidential } from '../lib/active-listings.mjs';
import { loadAreaBoard } from '../lib/area-board.mjs';
import { isOpenCallChoice, callWindows } from '../lib/call-times.mjs';
import { routeLead, INBOX } from '../lib/leads.mjs';
import { searchQuery } from '../lib/listings.mjs';
import { suggestPlace, widenNote, widenSearch } from '../lib/search-widen.mjs';

const NOW = Date.parse('2026-12-15T15:00:00Z');

function listing(overrides = {}) {
  return {
    ListingKey: 'CARDKEY01',
    StandardStatus: 'Active',
    MlsStatus: 'Active',
    TransactionType: 'For Sale',
    PropertyType: 'Residential',
    InternetEntireListingDisplayYN: true,
    InternetAddressDisplayYN: false,
    ListOfficeName: 'Example Brokerage',
    ListAgentFullName: 'Synthetic Agent',
    ListPrice: 500000,
    UnparsedAddress: '10 Fixture Road',
    City: 'Sarnia',
    BedroomsTotal: 3,
    BathroomsTotalInteger: 2,
    ModificationTimestamp: new Date(NOW).toISOString(),
    ...overrides,
  };
}

function jsonResponse(body, { status = 200 } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: name => (name.toLowerCase() === 'date' ? new Date(NOW).toUTCString() : null) },
    json: async () => body,
  };
}

test('price filters accept commas, dollar signs and spaces', () => {
  assert.equal(filterNumber('1,000,000'), '1000000');
  assert.equal(filterNumber('$ 2,000,000'), '2000000');
  assert.equal(filterNumber(' 750 000 '), '750000');
  const query = activeListingQuery({ minPrice: '1,000,000', maxPrice: '$2,000,000' });
  const filter = decodeURIComponent(query.get('$filter'));
  assert.match(filter, /ListPrice ge 1000000/);
  assert.match(filter, /ListPrice le 2000000/);
  assert.throws(() => filterNumber('abc'), /Enter valid price/);
  assert.match(searchQuery({ minPrice: '1,000,000' }).get('$filter'), /ListPrice ge 1000000/);
});

test('postal search keeps a PRIME brokerage row and does not exclude named properties', async () => {
  const row = listing({
    ListingKey: 'PRIMEPOSTAL1',
    ListOfficeName: 'PRIME Real Estate Brokerage',
    PostalCode: 'N6G 1A1',
    City: 'London',
    UnparsedAddress: '1 Synthetic Crescent',
  });
  const fetchImpl = async url => {
    const decoded = decodeURIComponent(url);
    const hit = decoded.includes("contains(PostalCode,'N6G 1A1')") || decoded.includes("contains(PostalCode,'N6G1A1')");
    return jsonResponse({ value: hit ? [row] : [], '@odata.count': hit ? 1 : 0 });
  };
  const result = await searchActiveResidential({ q: 'N6G 1A1' }, {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    fetchImpl,
    now: NOW,
  });
  assert.equal(result.listings.length, 1);
  assert.equal(result.listings[0].listOfficeName, 'PRIME Real Estate Brokerage');
  const filter = activeListingQuery({ q: 'N6G 1A1' }).get('$filter');
  assert.match(filter, /PostalCode/);
  assert.doesNotMatch(filter, /Brucefield|Driftwood|Pinetree|HULS|ListOfficeName ne/i);
  assert.doesNotMatch(listingEntityRequestUrl('PRIMEPOSTAL1'), /ListingId eq/);
});

test('search and area card urls resolve to that listing, even when extra rows come back', async () => {
  const rows = [
    listing({ ListingKey: 'CARDKEY01', City: 'Sarnia' }),
    listing({ ListingKey: 'CARDKEY02', City: 'Sarnia', UnparsedAddress: '11 Fixture Road' }),
  ];
    const extras = [listing({ ListingKey: 'OTHER0001', City: 'London', UnparsedAddress: '90 Other Road' }), ...rows];
  const urls = [];
  const fetchImpl = async url => {
    urls.push(url);
    const decoded = decodeURIComponent(url);
    const entity = decoded.match(/Property\('([^']+)'\)/);
    if (entity) {
      const row = rows.find(item => item.ListingKey === entity[1] || item.ListingId === entity[1]) || null;
      if (!row) return jsonResponse({ ListingKey: 'NOT-THE-CARD', StandardStatus: 'Active', TransactionType: 'For Sale', PropertyType: 'Residential', InternetEntireListingDisplayYN: true, ListOfficeName: 'Example Brokerage', ModificationTimestamp: new Date(NOW).toISOString() });
      return jsonResponse(row);
    }
    if (decoded.includes('Media(')) return jsonResponse({ value: [] });
    const cityRows = decoded.includes("City eq 'Sarnia'") ? rows : extras;
    return jsonResponse({ value: cityRows, '@odata.count': cityRows.length });
  };
  const env = { AMPRE_IDX_TOKEN: 'fixture-token' };
  const search = await searchActiveResidential({ city: 'Sarnia' }, { env, fetchImpl, now: NOW });
  assert.equal(search.listings.length, 2);
  for (const card of search.listings) {
    const detail = await getActiveResidentialListing(card.id, { env, fetchImpl, now: NOW });
    assert.equal(detail.available, true);
    assert.equal(detail.listing && detail.listing.id, card.id);
    assert.equal('/listings/' + card.id + '/', '/listings/' + detail.listing.id + '/');
  }
  const board = await loadAreaBoard({ city: 'Sarnia', type: 'residential' }, { env, fetchImpl, now: NOW, geocode: async () => null });
  assert.ok(board.listings.length >= 1);
  for (const card of board.listings) {
    const detail = await getActiveResidentialListing(card.id, { env, fetchImpl, now: NOW });
    assert.equal(detail.listing && detail.listing.id, card.id);
  }
  const missed = await getActiveResidentialListing('MISSINGKEY1', { env, fetchImpl, now: NOW });
  assert.equal(missed.listing, null);
  assert.equal(urls.some(url => decodeURIComponent(url).includes('ListingId eq')), false);
  const area = await fs.readFile('components/AreaBoard.tsx', 'utf8');
  assert.match(area, /\/listings\/' \+ card\.id \+ '\/'/);
});

test('the detail page lookup uses platform fetch when no fetch is passed', async () => {
  const row = listing({ ListingKey: 'PAGEKEY01' });
  const previous = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    const response = jsonResponse(row);
    response.headers = { get: name => (name.toLowerCase() === 'date' ? new Date().toUTCString() : null) };
    return response;
  };
  try {
    const detail = await getActiveResidentialListing('PAGEKEY01', { env: { AMPRE_IDX_TOKEN: 'fixture-token' } });
    assert.equal(detail.available, true);
    assert.equal(detail.listing && detail.listing.id, 'PAGEKEY01');
    assert.ok(calls >= 1);
  } finally {
    globalThis.fetch = previous;
  }
});

test('a card opened by listing id still resolves when the provider returns extra rows', async () => {
  const row = listing({ ListingKey: 'INTERNALKEY1', ListingId: 'MLSFIXTURE1' });
  const fetchImpl = async url => {
    const decoded = decodeURIComponent(url);
    if (decoded.includes("Property('MLSFIXTURE1')")) return jsonResponse(row);
    if (decoded.includes('ListingKey eq')) return jsonResponse({ value: [listing({ ListingKey: 'OTHER0009' }), row] });
    return jsonResponse({ ok: false }, { status: 404 });
  };
  const detail = await getActiveResidentialListing('MLSFIXTURE1', {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    fetchImpl,
    now: NOW,
  });
  assert.equal(detail.listing && detail.listing.id, 'INTERNALKEY1');
  assert.doesNotMatch(listingEntityRequestUrl('MLSFIXTURE1'), /ListingId eq/);
});

test('widen drops the narrowest filter, then postal, and never dead-ends', () => {
  const baths = widenSearch({ q: 'N6G 1A1', city: 'London', baths: '2', beds: '3', maxPrice: '900000' });
  assert.equal(baths.note, 'Removed the 2+ baths filter.');
  assert.match(baths.href, /q=N6G\+1A1|q=N6G%201A1/);
  assert.doesNotMatch(baths.href, /baths=/);
  const postal = widenSearch({ q: 'N6G 1A1', city: 'London' });
  assert.equal(postal.note, 'Showing homes within the N6G area of London.');
  assert.match(postal.href, /q=N6G/);
  assert.match(postal.href, /city=London/);
  const city = widenSearch({ q: 'N6G', city: 'London' });
  assert.equal(city.note, 'Showing homes in London.');
  assert.doesNotMatch(city.href, /q=/);
  const alone = widenSearch({ q: 'N6G1A1' });
  assert.equal(alone.note, 'Showing homes within the N6G area.');
  const address = widenSearch({ q: '123 Fake Street' });
  assert.equal(address.addressMiss, true);
  assert.match(address.note, /No exact address match/);
  assert.equal(address.href.startsWith('/listings/?'), true);
  assert.equal(suggestPlace('Londn'), 'London');
  const meant = widenSearch({ q: 'Londn' });
  assert.match(meant.note, /Did you mean London/);
  assert.match(meant.href, /city=London/);
  const broad = widenSearch({});
  assert.equal(broad.href, '/contact/');
  assert.match(broad.note, /Ask the PRIME team/);
  assert.equal(widenNote('baths', { was: '2' }), 'Removed the 2+ baths filter.');
  assert.equal(widenNote('fsa', { q: 'N6G' }), 'Showing homes within the N6G area.');
});

test('same-day call slots inside two hours, and past dates, are closed', () => {
  const midMorning = new Date('2026-12-16T15:00:00Z');
  assert.equal(isOpenCallChoice('Wednesday, December 16, Morning', midMorning), false);
  assert.equal(isOpenCallChoice('Wednesday, December 16, Afternoon', midMorning), true);
  const late = new Date('2026-12-17T03:30:00Z');
  const windows = callWindows(late, 5);
  assert.equal(windows.some(item => item.day === 'Wednesday, December 16'), false);
  assert.equal(windows[0].day.startsWith('Thursday'), true);
  assert.equal(windows[0].part, 'Morning');
  const early = new Date('2026-12-16T11:00:00Z');
  assert.equal(isOpenCallChoice('Wednesday, December 16, Morning', early), true);
});

test('join and market insights use the same unassigned intake inbox', async () => {
  const market = routeLead({ kind: 'market', intent: 'general', asset: 'residential', city: 'London', name: 'Preview Person', email: 'preview@example.invalid' });
  const recruiting = routeLead({ kind: 'recruiting', intent: 'recruiting', asset: 'residential', city: '', name: 'Preview Person', email: 'preview@example.invalid' });
  assert.equal(market.intake, INBOX);
  assert.equal(recruiting.intake, INBOX);
  assert.equal(market.assignedUserId, undefined);
  const insights = await fs.readFile('app/market-insights/page.tsx', 'utf8');
  const join = await fs.readFile('app/join/page.tsx', 'utf8');
  const form = await fs.readFile('components/LeadForm.tsx', 'utf8');
  assert.match(insights, /LeadForm/);
  assert.match(insights, /Request local market brief/);
  assert.match(join, /Send application/);
  assert.doesNotMatch(insights, /Send this form/);
  assert.doesNotMatch(join, /Send this form/);
  assert.match(form, /\/api\/leads/);
  assert.match(form, /The PRIME team has your inquiry/);
});

test('account, signup, nav and hero copy from the test notes', async () => {
  const account = await fs.readFile('components/AccountDesk.tsx', 'utf8');
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const hero = await fs.readFile('components/HeroSlides.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  const leads = await fs.readFile('app/api/leads/route.ts', 'utf8');
  assert.match(account, /Open the verification link to see sold home prices\. The link expires in 30 minutes\./);
  assert.match(account, /Terms of Use/);
  assert.doesNotMatch(account, /Read the terms/);
  assert.doesNotMatch(chrome, /site-actions/);
  assert.match(chrome, />Call</);
  assert.match(chrome, />Email</);
  assert.match(chrome, /Log in \/ Create account/);
  assert.match(hero, /touchend/);
  assert.match(css, /\.hero-dot \{[^}]*width: 44px/);
  assert.match(css, /input\[type="checkbox"\]/);
  assert.match(css, /width: 22px !important/);
  assert.match(css, /\.site-chrome \.prime-nav/);
  assert.match(browser, /ListingCard/);
  assert.match(await fs.readFile('components/ListingCard.tsx', 'utf8'), /listing-card-photo/);
  assert.match(await fs.readFile('components/ListingCard.tsx', 'utf8'), /loading=\{eager \? 'eager' : 'lazy'\}/);
  assert.match(browser, /Widen this search/);
  assert.match(browser, /No exact address match/);
  assert.doesNotMatch(browser, /Nothing was widened|filters were not/i);
  assert.match(leads, /isOpenCallChoice/);
  assert.doesNotMatch([account, chrome, hero, browser, insightsSafe(await fs.readFile('app/market-insights/page.tsx', 'utf8'))].join('\n'), /—/);
});

function insightsSafe(source) {
  return source;
}
