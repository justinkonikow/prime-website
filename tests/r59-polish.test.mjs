import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { phoneError, phoneLooksValid, PHONE_INVALID_MESSAGE } from '../lib/phone.mjs';
import { curiousWatchHref, sellerCity, townFromAddress } from '../lib/seller-town.mjs';
import { sellerAssetClass } from '../lib/seller-asset.mjs';
import { accountTabFromQuery } from '../lib/account-tab.mjs';
import { validateLead } from '../lib/leads.mjs';
import { classifyAssetClass } from '../lib/specialist-routing.mjs';

test('phone validation rejects letters and accepts formatted 10-digit numbers', () => {
  assert.equal(phoneLooksValid('abc'), false);
  assert.equal(phoneLooksValid('519-555-0199'), true);
  assert.equal(phoneLooksValid('(519) 555-0199'), true);
  assert.equal(phoneLooksValid(''), true);
  assert.match(phoneError('abc'), /10-digit phone number/);
  assert.equal(phoneError('abc', { required: true }), PHONE_INVALID_MESSAGE);
  assert.equal(phoneError('519-555-0199', { required: true }), '');
  assert.throws(() => validateLead({
    name: 'Synthetic QA',
    email: 'qa@example.invalid',
    consent: true,
    phone: 'abc',
  }), /10-digit phone number/);
  assert.equal(validateLead({
    name: 'Synthetic QA',
    email: 'qa@example.invalid',
    consent: true,
    phone: '519-555-0199',
  }).phone, '519-555-0199');
  assert.equal(validateLead({
    name: 'Synthetic QA',
    email: 'qa@example.invalid',
    consent: true,
    phone: '(519) 555-0199',
  }).phone, '(519) 555-0199');
});

test('seller town extraction reads Bayfield, St. Thomas, and the regional fallback', () => {
  assert.equal(townFromAddress('42 Main St, Bayfield, ON'), 'Bayfield');
  assert.equal(townFromAddress('120 Talbot St, St. Thomas'), 'St. Thomas');
  assert.equal(townFromAddress('12 Secret Street'), 'Southwestern Ontario');
  assert.equal(sellerCity('42 Main St, Bayfield, ON', 'Southwestern Ontario'), 'Bayfield');
  assert.equal(curiousWatchHref('Bayfield'), '/alerts/?area=Bayfield');
  assert.equal(curiousWatchHref('St. Thomas'), '/alerts/?area=St.%20Thomas');
});

test('seller property types map onto lead asset classes', () => {
  assert.equal(sellerAssetClass('house'), 'residential');
  assert.equal(sellerAssetClass('Detached'), 'residential');
  assert.equal(sellerAssetClass('condo'), 'residential');
  assert.equal(sellerAssetClass('Condo'), 'residential');
  assert.equal(sellerAssetClass('cottage'), 'waterfront');
  assert.equal(sellerAssetClass('Waterfront'), 'waterfront');
  assert.equal(sellerAssetClass('farm'), 'farms_land');
  assert.equal(sellerAssetClass('Farm / Rural'), 'farms_land');
  assert.equal(sellerAssetClass('Land / Lot'), 'farms_land');
  assert.equal(sellerAssetClass('commercial'), 'commercial');
  assert.equal(sellerAssetClass('Commercial'), 'commercial');
  assert.equal(classifyAssetClass({ kind: 'walkthrough', intent: 'sell', assetClass: 'waterfront' }), 'waterfront');
  assert.equal(classifyAssetClass({ kind: 'walkthrough', intent: 'sell' }), 'seller');
});

test('account sign-in query opens the Sign in tab', async () => {
  assert.equal(accountTabFromQuery({ mode: 'signin' }), 'signin');
  assert.equal(accountTabFromQuery({ tab: 'signin' }), 'signin');
  assert.equal(accountTabFromQuery({}), 'create');
  const page = await fs.readFile('app/account/page.tsx', 'utf8');
  const desk = await fs.readFile('components/AccountDesk.tsx', 'utf8');
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const buyers = await fs.readFile('app/buyers/page.tsx', 'utf8');
  assert.match(page, /accountTabFromQuery/);
  assert.match(page, /initialTab=\{initialTab\}/);
  assert.match(desk, /Sign in to your account/);
  assert.match(desk, /Create free account/);
  assert.match(desk, /@primebrokerage\.ca/);
  assert.match(desk, /competingBrokerageEmail/);
  assert.match(desk, /consumerAttestation/);
  assert.match(chrome, /mode=signin/);
  assert.match(buyers, /\/account\/\?mode=signin/);
});

test('R59 locks team form width, seller back, phone checks, and preflight coverage', async () => {
  const css = await fs.readFile('app/claude.css', 'utf8');
  const team = await fs.readFile('components/TeamGrid.tsx', 'utf8');
  const form = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  const leadForm = await fs.readFile('components/LeadForm.tsx', 'utf8');
  const leads = await fs.readFile('lib/leads.mjs', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');
  assert.match(css, /grid-column:\s*1\s*\/\s*-1/);
  assert.match(team, /agent-ask/);
  assert.match(form, /Edit address/);
  assert.match(form, />Back</);
  assert.match(form, /sellerCity/);
  assert.match(form, /sellerAssetClass/);
  assert.match(form, /curiousWatchHref/);
  assert.match(form, /phoneError/);
  assert.match(leadForm, /phoneError/);
  assert.match(leads, /phoneLooksValid/);
  assert.match(preflight, /our-team/);
  assert.match(preflight, /mode=signin/);
  assert.match(preflight, /abc/);
  assert.match(preflight, /Edit address|Back/);
});
