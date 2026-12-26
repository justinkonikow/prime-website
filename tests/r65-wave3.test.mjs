import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

test('R65 keeps one listings view toggle and an inline open house control', async () => {
  const browser = await fs.readFile('components/ListingsBrowser.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  assert.equal((browser.match(/className="view-toggle/g) || []).length, 1);
  assert.match(browser, /map-view-toggle/);
  assert.match(css, /\.listings-open-house \{[^}]*flex-direction: row;[^}]*align-items: center;[^}]*gap: 8px/);
});

test('R65 luxury templates keep required copy and avoid the office address on valuation', async () => {
  const home = await fs.readFile('components/HomeSearch.tsx', 'utf8');
  const buyers = await fs.readFile('app/buyers/page.tsx', 'utf8');
  const sellers = await fs.readFile('app/sellers/page.tsx', 'utf8');
  const valuation = await fs.readFile('app/home-valuation/page.tsx', 'utf8');
  const showcase = await fs.readFile('components/SellerMediaShowcase.tsx', 'utf8');
  const team = await fs.readFile('components/TeamGrid.tsx', 'utf8');
  const insights = await fs.readFile('app/market-insights/page.tsx', 'utf8');
  const account = await fs.readFile('components/AccountDesk.tsx', 'utf8');
  const contact = await fs.readFile('app/contact-us/page.tsx', 'utf8');
  const referral = await fs.readFile('app/find-an-agent/page.tsx', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');
  for (const place of ['London', 'Byron', 'Grand Bend', 'Port Stanley', 'St. Thomas', 'Stratford', 'Sarnia', 'Waterfront', 'Luxury']) {
    assert.match(home, new RegExp(place.replace('.', '\\.')));
  }
  assert.match(buyers, /Find your next home across Southwestern Ontario\./);
  assert.match(buyers, /HomeSearch status="" showValue=\{false\}/);
  assert.match(buyers, /Map Search/);
  assert.match(buyers, /Sold Data/);
  assert.match(buyers, /Off-Market Watch/);
  assert.match(sellers, /SellerMediaShowcase/);
  assert.match(valuation, /SellerMediaShowcase/);
  assert.match(valuation, /Every valuation is reviewed by a local PRIME specialist/);
  assert.equal(showcase.includes('Villagewalk'), false);
  assert.equal(valuation.includes('Villagewalk'), false);
  for (const label of ['All Specialists', 'Residential & Luxury', 'Waterfront', 'Farms & Rural', 'Commercial', 'Leadership']) {
    assert.match(team, new RegExp(label.replace('&', '&')));
  }
  assert.equal(team.includes('agent-social'), false);
  assert.match(insights, /London and Middlesex/);
  assert.match(insights, /Elgin and Lake Erie/);
  assert.match(insights, /Huron and Lake Huron/);
  assert.match(insights, /Oxford and Perth/);
  assert.match(insights, /\/images\/areas\/area-london\.jpg/);
  assert.match(insights, /\/images\/areas\/area-port-stanley\.jpg/);
  assert.match(insights, /\/images\/areas\/area-grand-bend\.jpg/);
  assert.match(insights, /\/images\/communities\/poi-perth-county\.jpg/);
  assert.match(insights, /Port Stanley Main Beach photographed by PRIME Media/);
  assert.doesNotMatch(insights, /sellers-hero|area-byron|asset-luxury|asset-residential|asset-new-development/);
  assert.match(insights, /Request local market brief/);
  assert.match(insights, /data-market-widget="placeholder"/);
  assert.match(account, /SavedHomes/);
  assert.match(account, /SavedSearches/);
  assert.match(account, /name="consumerAttestation"/);
  assert.doesNotMatch(account, /defaultChecked/);
  assert.match(contact, /contact-layout/);
  assert.match(contact, /NEXT_PUBLIC_WEBSITE_PHONE|WEBSITE_PHONE_DISPLAY/);
  assert.match(contact, /sms:/);
  assert.match(contact, /Book a 15-minute call/);
  assert.match(contact, /Villagewalk/);
  assert.match(referral, /Global Partner Network/);
  assert.match(preflight, /r65_/);
  assert.match(preflight, /\/buyers\//);
  assert.match(preflight, /\/account\//);
  assert.doesNotMatch(home + buyers + sellers + valuation + showcase + team + insights + contact + referral, /\u2014|\u2013/);
});
