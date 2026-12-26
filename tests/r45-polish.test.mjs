import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

test('R45 menu, buyers, hero, and reviews stay clear', async () => {
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  const buyers = await fs.readFile('app/buyers/page.tsx', 'utf8');
  const reviews = await fs.readFile('components/ReviewFeed.tsx', 'utf8');
  const config = await fs.readFile('next.config.mjs', 'utf8');
  assert.match(chrome, /className="nav-menu-scroll"/);
  assert.match(chrome, /Book a Home Valuation/);
  assert.match(css, /\.nav-links\.open \.nav-menu-scroll \{[\s\S]*overflow-y: auto/);
  assert.match(css, /\.nav-links\.open \.nav-menu-actions \{[\s\S]*flex-shrink: 0/);
  assert.match(css, /\.hc-hero \.hc-kicker \{[\s\S]*color: #f4fbff/);
  assert.match(css, /calc\(\(100cqi - 32px\) \/ 3\)/);
  assert.match(reviews, /min-width: 1100px/);
  assert.equal((buyers.match(/Search active listings from brokerages across Ontario/g) || []).length, 1);
  assert.doesNotMatch(buyers, /Enter an address, city, or postal code\./);
  assert.match(buyers, /HomeSearch status="" showValue=\{false\}/);
  assert.match(config, /position: 'bottom-right'/);
  assert.doesNotMatch(chrome + css + buyers + reviews, /\u2014/);
});
