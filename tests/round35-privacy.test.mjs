import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

test('the privacy policy explains YouTube API Services and keeps the office details', async () => {
  const policy = await fs.readFile('components/PrivacyPolicy.tsx', 'utf8');
  const page = await fs.readFile('app/privacy-policy/page.tsx', 'utf8');
  const footer = await fs.readFile('components/Chrome.tsx', 'utf8');
  const notice = await fs.readFile('public/privacy.json', 'utf8');
  assert.match(page, /PrivacyPolicy/);
  assert.match(policy, /YouTube API Services/);
  assert.match(policy, /manage its own YouTube channels/);
  assert.match(policy, /video uploads, metadata, thumbnails, and channel analytics/);
  assert.match(policy, /https:\/\/www\.youtube\.com\/t\/terms/);
  assert.match(policy, /https:\/\/policies\.google\.com\/privacy/);
  assert.match(policy, /https:\/\/security\.google\.com\/settings\/security\/permissions/);
  assert.match(policy, /No YouTube user data is sold or shared with third parties/);
  assert.match(footer, /\/privacy-policy\//);
  assert.match(notice, /info@primebrokerage\.ca/);
  assert.match(notice, /302-200 Villagewalk Boulevard, London, ON N5X 0A6/);
  assert.match(notice, /519 473 9992|519-473-9992/);
  for (const file of [policy, page]) {
    assert.equal(file.includes('\u2014'), false);
    assert.equal(file.includes('\u2013'), false);
    assert.equal(file.includes('Justin Konikow'), false);
    assert.equal(file.includes('Shannon Grogan'), false);
  }
});
