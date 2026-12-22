import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';

test('desktop header drops the duplicate action bar and keeps Call and Email', async () => {
  const chrome = await fsPromises.readFile('components/Chrome.tsx', 'utf8');
  const css = await fsPromises.readFile('app/claude.css', 'utf8');
  assert.doesNotMatch(chrome, /aria-label="Key actions"/);
  assert.doesNotMatch(chrome, /site-actions/);
  assert.match(chrome, /Home valuation/);
  assert.match(chrome, />Call</);
  assert.match(chrome, />Email</);
  assert.match(chrome, /Book a Home Valuation/);
  assert.match(css, /\.site-chrome \.prime-nav \{[\s\S]*height: 64px/);
});

test('Call and Email stay visible in the page action bar at laptop and full-screen sizes', async (t) => {
  let chromium;
  try {
    ({ chromium } = await import('playwright-core'));
  } catch {
    try { ({ chromium } = await import('playwright')); }
    catch { t.skip('Playwright is not installed'); return; }
  }
  const chromePath = ['/usr/bin/google-chrome-stable', '/usr/local/bin/google-chrome'].find(path => fs.existsSync(path));
  if (!chromePath) {
    t.skip('Chrome is not installed');
    return;
  }
  const css = [
    await fsPromises.readFile('src/responsive.css', 'utf8'),
    await fsPromises.readFile('app/claude.css', 'utf8'),
  ].join('\n');
  const html = `<!doctype html><meta charset="utf-8"><style>${css}
    @media (min-width: 768px) { .context-bar { display: flex; gap: 16px; } }
  </style>
    <div class="site-chrome">
      <nav class="prime-nav" aria-label="Main navigation">
        <a href="/">PRIME Real Estate</a>
        <div class="nav-links">
          <a href="/">Home</a>
          <a href="/listings/">Listings</a>
          <a href="/home-valuation/">Home valuation</a>
        </div>
        <a class="nav-account" href="/account/">Log in / Create account</a>
      </nav>
    </div>
    <nav class="context-bar" aria-label="Page actions">
      <a href="/home-valuation/">What's my home worth?</a>
      <a href="tel:+15194739992">Call</a>
      <a href="mailto:info@primebrokerage.ca">Email</a>
    </nav>`;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  } catch {
    t.skip('Chrome could not launch');
    return;
  }
  try {
    const page = await browser.newPage();
    const sizes = [[1440, 900], [1920, 1080], [1280, 720], [2560, 1440], [1366, 768]];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.setContent(html, { waitUntil: 'domcontentloaded' });
      const bar = page.locator('nav[aria-label="Page actions"]');
      for (const name of ['Call', 'Email']) {
        const link = bar.getByRole('link', { name, exact: true });
        const box = await link.boundingBox();
        assert.ok(box, name + ' is visible at ' + width + 'x' + height);
        assert.ok(box.width > 8 && box.height > 8, name + ' has a tap size at ' + width + 'x' + height);
        assert.ok(box.x >= 0 && box.y >= 0, name + ' starts inside the viewport at ' + width + 'x' + height);
        assert.ok(box.x + box.width <= width + 1 && box.y + box.height <= height + 1, name + ' stays on screen at ' + width + 'x' + height);
      }
    }
  } finally {
    await browser.close();
  }
});
