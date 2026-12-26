import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { SESSION_FOLLOW_UP, VALUE_RANGE_PROMISE } from '../lib/seller-copy.mjs';
import { visitorMessage } from '../lib/visitor-mail.mjs';

const DAY = /within one business day/g;

async function sourceFiles(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await sourceFiles(full));
    else if (/\.(tsx|ts|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function backToBack(text) {
  return /within one business day[\s\S]{0,180}within one business day/.test(text);
}

test('soon and plan thank-yous use one follow-up sentence', async () => {
  assert.equal(SESSION_FOLLOW_UP, 'A PRIME local specialist is reviewing your home now and will reach out shortly with your value range.');
  assert.equal((SESSION_FOLLOW_UP.match(DAY) || []).length, 0);
  const form = await fs.readFile('components/ValuationForm.tsx', 'utf8');
  const thanks = form.slice(form.indexOf('if (step === 3)'), form.indexOf('valuation-steps'));
  const sessionBranch = thanks.slice(thanks.indexOf('session ?'), thanks.indexOf(': ('));
  assert.match(sessionBranch, /SESSION_FOLLOW_UP/);
  assert.doesNotMatch(sessionBranch, /VALUE_RANGE_PROMISE/);
  assert.equal((thanks.match(/SESSION_FOLLOW_UP/g) || []).length, 1);
  assert.equal((thanks.match(/VALUE_RANGE_PROMISE/g) || []).length, 1);
  for (const root of ['app', 'components']) {
    for (const file of await sourceFiles(root)) {
      const source = await fs.readFile(file, 'utf8');
      assert.equal(backToBack(source), false, file);
    }
  }
});

test('seller emails use the short reach-out promise once', () => {
  const base = {
    name: 'Preview Person',
    email: 'preview@example.invalid',
    consent: true,
    kind: 'walkthrough',
    city: 'London',
    propertyAddress: '1 Sample Street',
    sourcePage: '/home-valuation/',
  };
  const env = { SITE_ORIGIN: 'https://prototype.primebrokerage.ca' };
  for (const timeline of ['0-3', '3-12']) {
    const message = visitorMessage({ ...base, timeline }, env);
    assert.equal((message.text.match(DAY) || []).length, 0, timeline);
    assert.match(message.text, /A PRIME local specialist is reviewing your home now and will reach out shortly with your value range\./);
    assert.equal((message.text.match(/will reach out shortly with your value range/g) || []).length, 1, timeline);
  }
  const curious = visitorMessage({ ...base, timeline: 'curious' }, env);
  assert.equal((curious.text.match(DAY) || []).length, 0);
  assert.match(curious.text, new RegExp(VALUE_RANGE_PROMISE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(curious.text, /call you and email/);
});
