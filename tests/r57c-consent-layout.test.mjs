import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

test('cookie banner stays a desktop card and does not stack on the phone action bar', async () => {
  const css = await fs.readFile('app/claude.css', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');
  assert.match(css, /@media \(min-width: 769px\) \{\s*\.consent-banner \{[\s\S]*max-width: 360px/);
  assert.match(css, /right: 16px/);
  assert.match(css, /body\.has-consent-banner \.context-bar/);
  assert.match(css, /body\.has-consent-banner \.proto-mobile-bar/);
  assert.match(preflight, /assertConsentGeometry/);
  assert.match(preflight, /elementFromPoint/);
  assert.match(preflight, /\/buyers\//);
  assert.match(preflight, /width: 1280, height: 800/);
  assert.match(preflight, /width: 390, height: 844/);
});
