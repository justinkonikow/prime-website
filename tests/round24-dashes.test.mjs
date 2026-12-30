import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { notification, validateLead } from '../lib/leads.mjs';
import { homeValueSubject } from '../lib/seller-copy.mjs';
import { visitorMessage } from '../lib/visitor-mail.mjs';
import { areaFaqs, farmFaqs } from '../lib/area-faqs.mjs';
import { assetPageCopy } from '../lib/asset-page-copy.mjs';
import { listingJsonLd, organizationJsonLd, websiteJsonLd, agentJsonLd } from '../lib/structured-data.mjs';
import { pageMetadata } from '../lib/page-metadata.mjs';
import { VOW_TERMS_TEXT } from '../lib/vow-terms.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../lib/vow-policy.mjs';
import { checklistBlocks, readChecklist } from '../lib/checklist-render.mjs';

const EM = '\u2014';
const EN = '\u2013';
const CODE = new Set(['.tsx', '.ts', '.jsx', '.js', '.mjs', '.css']);

function stripComments(source) {
  let out = '';
  let i = 0;
  let state = 'code';
  while (i < source.length) {
    const c = source[i];
    const n = source[i + 1];
    if (state === 'code') {
      if (c === '/' && n === '/') { state = 'line'; i += 2; continue; }
      if (c === '/' && n === '*') { state = 'block'; i += 2; continue; }
      if (c === "'") { state = 'sq'; out += c; i += 1; continue; }
      if (c === '"') { state = 'dq'; out += c; i += 1; continue; }
      if (c === '`') { state = 'tpl'; out += c; i += 1; continue; }
      out += c;
      i += 1;
      continue;
    }
    if (state === 'line') {
      if (c === '\n') { state = 'code'; out += c; }
      i += 1;
      continue;
    }
    if (state === 'block') {
      if (c === '*' && n === '/') { state = 'code'; i += 2; continue; }
      i += 1;
      continue;
    }
    out += c;
    if (c === '\\') { out += n || ''; i += 2; continue; }
    const quote = state === 'sq' ? "'" : state === 'dq' ? '"' : '`';
    if (c === quote) state = 'code';
    i += 1;
  }
  return out;
}

async function filesUnder(dir, exts) {
  const out = [];
  async function walk(current) {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (exts.has(path.extname(entry.name))) out.push(full);
    }
  }
  await walk(dir);
  return out;
}

function assertClean(label, text) {
  assert.equal(String(text).includes(EM), false, label + ' contains an em dash');
  assert.equal(String(text).includes(EN), false, label + ' contains an en dash');
}

test('rendered prototype copy has no em dash or en dash', async () => {
  const roots = [
    ['app', new Set([...CODE, '.md', '.json'])],
    ['components', new Set([...CODE, '.md', '.json'])],
    ['lib', new Set([...CODE, '.json'])],
  ];
  for (const [dir, exts] of roots) {
    for (const file of await filesUnder(dir, exts)) {
      const raw = await fs.readFile(file, 'utf8');
      const visible = CODE.has(path.extname(file)) ? stripComments(raw) : raw;
      assertClean(file, visible);
    }
  }
  for (const file of ['content/buyer-checklist.md', 'content/seller-prep-checklist.md']) {
    assertClean(file, checklistBlocks(readChecklist(path.basename(file))).map(block => block.text).join('\n'));
  }
  for (const file of await filesUnder('content/seo', new Set(['.md', '.csv']))) {
    assertClean(file, await fs.readFile(file, 'utf8'));
  }
  const rendered = [
    VOW_TERMS_TEXT,
    VOW_RELIABLE_NOTICE,
    VOW_BONA_FIDE_NOTICE,
    VOW_NOT_FULL_ACCESS_NOTICE,
    VOW_COPYRIGHT_NOTICE,
    JSON.stringify(areaFaqs('Byron')),
    JSON.stringify(farmFaqs('Exeter')),
    JSON.stringify(assetPageCopy({ communityName: 'Byron', assetClass: 'residential', containedIn: 'London' })),
    JSON.stringify(organizationJsonLd()),
    JSON.stringify(websiteJsonLd()),
    JSON.stringify(agentJsonLd({ name: 'Fixture Agent', slug: 'fixture-agent', email: 'fixture@example.invalid', title: 'Salesperson' })),
    JSON.stringify(listingJsonLd({
      internetDisplay: true,
      addressDisplay: true,
      listOfficeName: 'PRIME Real Estate Brokerage',
      address: '1 Fixture Road',
      price: 100000,
      id: 'FIXTUREKEY1',
    }, { LISTING_DISPLAY_APPROVED: '1' })),
    JSON.stringify(pageMetadata('/')),
    JSON.stringify(pageMetadata('/listings')),
    JSON.stringify(pageMetadata('/home-valuation')),
    JSON.stringify(pageMetadata('/account')),
  ];
  rendered.forEach((text, index) => assertClean('rendered copy ' + index, text));
});

test('email templates have no em dash or en dash, and the home value subject stays exact', () => {
  const env = { MAIL_FROM: 'website@primebrokerage.ca' };
  const person = {
    name: 'Fixture Person',
    email: 'fixture@example.invalid',
    consent: true,
    city: 'Byron',
    propertyAddress: '1 Fixture Road',
    sourcePage: '/home-valuation/',
    message: 'Please call me about this home.',
  };
  const hot = validateLead({ ...person, kind: 'walkthrough', timeline: '0-3', subject: 'Home value' });
  const warm = validateLead({
    ...person,
    kind: 'walkthrough',
    timeline: '3-12',
    preferredTime: 'Tuesday, December 16, Morning',
    subject: 'Home value',
  });
  const inquiry = validateLead({ ...person, kind: 'contact', intent: 'buy', subject: 'Website inquiry', sourcePage: '/contact/' });
  const portal = validateLead({
    ...person,
    kind: 'portal',
    intent: 'general',
    subject: 'Verified PRIME portal account: account service only',
    message: 'Account service only.',
    sourcePage: '/account/',
  }, { allowPortal: true });
  const watch = validateLead({ ...person, kind: 'alert', intent: 'buy', subject: 'Watch this area', sourcePage: '/london/byron/' });
  assert.equal(homeValueSubject(warm), '[WARM 3-12mo] Home value, Byron: Tuesday, December 16, Morning');
  const mails = [
    notification({ id: 'fixture-receipt-1', lead: hot, channels: { crm: { done: false } }, newsletterRequest: false }, env),
    notification({ id: 'fixture-receipt-2', lead: warm, channels: { crm: { done: false } }, newsletterRequest: false }, env),
    notification({ id: 'fixture-receipt-3', lead: inquiry, channels: { crm: { done: false } }, newsletterRequest: false }, env),
    notification({ id: 'fixture-receipt-4', lead: portal, channels: { crm: { done: true } }, newsletterRequest: false }, env),
    visitorMessage(warm, env),
    visitorMessage(watch, env),
  ];
  for (const mail of mails) {
    assert.ok(mail);
    assertClean(mail.subject, mail.subject + '\n' + mail.text + '\n' + mail.html);
  }
  assert.match(mails[3].text, /Verified PRIME portal account: account service only/);
  assert.equal(mails[2].subject, '[ACTION REQUIRED - CRM SYNC FAILED] [PRIME website] buy: Fixture Person, fixture-');
});
