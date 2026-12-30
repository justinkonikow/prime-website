import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

test('cookie banner docks as a slim bar and stays clear of the phone action bar', async () => {
  const css = await fs.readFile('app/claude.css', 'utf8');
  const preflight = await fs.readFile('scripts/preflight.mjs', 'utf8');
  assert.match(css, /R74 Wave 12/);
  assert.match(css, /--consent-bar-h: 64px/);
  assert.match(css, /width: 100% !important/);
  assert.match(css, /body\.has-consent-banner \.context-bar/);
  assert.match(css, /body\.has-consent-banner \.proto-mobile-bar/);
  assert.match(css, /body\.has-consent-banner \.context-bar,[\s\S]*bottom: calc\(var\(--consent-bar-h, 64px\)/);
  assert.match(preflight, /assertConsentGeometry/);
  assert.match(preflight, /elementFromPoint/);
  assert.match(preflight, /\/buyers\//);
  assert.match(preflight, /width: 1280, height: 800/);
  assert.match(preflight, /width: 390, height: 844/);
  assert.match(preflight, /assertWave12/);
});
