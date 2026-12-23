import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { preflightFixturesEnabled } from '../lib/preflight-fixtures.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PORT = Number(process.env.PREFLIGHT_PORT || 3064);
const BASE = 'http://localhost:' + PORT;
const ROUTES = ['/', '/listings/', '/buy/', '/sell/', '/areas/', '/find-an-agent/', '/contact/'];
const WIDTHS = [390, 900, 1024, 1100, 1280, 1440];

function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find(file => fs.existsSync(file)) || '';
}

function run(command, args, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: ROOT, env, stdio: 'inherit' });
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(command + ' exited ' + code)));
  });
}

async function waitForHealth() {
  const started = Date.now();
  while (Date.now() - started < 60000) {
    try {
      const response = await fetch(BASE + '/api/health');
      if (response.ok) return;
    } catch {
      /* server is still starting */
    }
    await new Promise(resolve => setTimeout(resolve, 400));
  }
  throw new Error('preflight server did not become healthy');
}

async function withPage(browser, width, fn) {
  const page = await browser.newPage({ viewport: { width, height: width <= 390 ? 844 : 1100 } });
  const errors = [];
  page.on('pageerror', error => errors.push(String(error && error.message || error)));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  try {
    await fn(page, errors);
  } finally {
    await page.close();
  }
}

async function settle(page) {
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(1200);
  await page.evaluate(async () => {
    const images = [...document.images];
    await Promise.all(images.map(img => img.complete ? Promise.resolve() : new Promise(resolve => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    })));
  });
}

async function assertLayout(page, route, width) {
  const response = await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
  if (!response || response.status() >= 400) throw new Error(route + ' returned ' + (response && response.status()));
  await settle(page);
  const metrics = await page.evaluate(() => {
    const broken = [...document.images]
      .filter(img => {
        const src = img.currentSrc || img.src || '';
        return src.startsWith(location.origin) && img.naturalWidth <= 0;
      })
      .map(img => img.currentSrc || img.src);
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      broken,
    };
  });
  if (metrics.scrollWidth > metrics.innerWidth) {
    throw new Error(route + ' at ' + width + 'px overflowed: ' + metrics.scrollWidth + ' > ' + metrics.innerWidth);
  }
  if (metrics.broken.length) throw new Error(route + ' at ' + width + 'px has broken images');
  const header = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('.prime-nav a, .prime-nav button')];
    return nodes.filter(node => {
      const style = window.getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    }).map(node => ({
      name: (node.textContent || node.getAttribute('aria-label') || '').trim(),
      right: node.getBoundingClientRect().right,
    }));
  });
  for (const item of header) {
    if (item.right > width + 0.5) throw new Error(route + ' header clipped at ' + width + 'px: ' + item.name);
  }
  const signIn = header.find(item => /Sign in|My account/.test(item.name));
  if (!signIn) throw new Error(route + ' at ' + width + 'px is missing the Sign in control');
}

async function assertListingsControls(page, width) {
  await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
  await settle(page);
  if (width <= 767) {
    const toggle = page.locator('button.listings-filters-toggle');
    if (await toggle.count() && await toggle.isVisible()) await toggle.click();
  }
  const box = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('form.listings-filters input, form.listings-filters select, form.listings-filters button')];
    return nodes.map(node => {
      const rect = node.getBoundingClientRect();
      const style = window.getComputedStyle(node);
      return {
        name: node.getAttribute('aria-label') || node.textContent.trim() || node.getAttribute('name') || node.tagName,
        right: rect.right,
        left: rect.left,
        width: rect.width,
        hidden: (node instanceof HTMLInputElement && node.type === 'hidden') || style.display === 'none' || style.visibility === 'hidden',
      };
    });
  });
  for (const item of box) {
    if (item.hidden || item.width <= 0) continue;
    if (item.right > width + 0.5 || item.left < -0.5) {
      throw new Error('listings control clipped at ' + width + 'px: ' + item.name);
    }
  }
  const city = await page.locator('select[aria-label="City / municipality / county"]').inputValue();
  const first = await page.locator('select[aria-label="City / municipality / county"] option').first().textContent();
  if (city !== 'London') throw new Error('default city is not London');
  if ((first || '').trim() !== 'All Ontario') throw new Error('All Ontario is not the first city option');
  const cards = await page.locator('[data-listing-card="true"] .listing-card-broker').allTextContents();
  if (!cards.length) throw new Error('listing cards are missing the attribution footer');
  if (cards.some(text => /Listing brokerage:/i.test(text))) throw new Error('listing cards still use the brokerage prefix');
  if (!cards.some(text => text.includes('SYNTHLONDON1, Synthetic Brokerage'))) {
    throw new Error('listing card footer is missing the MLS number and brokerage');
  }
}

async function assertSearchFlows(page) {
  await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
  await page.locator('input[aria-label="Search listings"]').fill('london ontario');
  await page.locator('input[aria-label="Search listings"]').press('Enter');
  await page.waitForURL(/q=london(\+|%20)ontario/i);
  const londonText = await page.locator('main').innerText();
  if (/Toronto|Brampton/i.test(londonText)) throw new Error('london ontario widened outside London');
  if (!/Synthetic Street|Fixture Avenue/i.test(londonText)) {
    throw new Error('london ontario search did not stay on the synthetic London fixtures');
  }

  for (const term of ['st thomas', 'St. Thomas', 'Bayfield', 'Grand Bend', 'Port Stanley', 'Strathroy', 'Woodstock', 'Sarnia', 'Stratford', 'St. Marys', 'london ontario']) {
    await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
    await page.locator('input[aria-label="Search listings"]').fill(term);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(/[?&]q=/);
    const url = new URL(page.url());
    const city = url.searchParams.get('city') || '';
    if (term !== 'london ontario' && city === 'London') throw new Error(term + ' kept the default London city');
    if (term === 'london ontario' && city && city !== 'London') throw new Error('london ontario left London');
    const text = await page.locator('main').innerText();
    if (/No active listings matched/.test(text)) throw new Error(term + ' returned no synthetic listings');
  }

  await page.goto(BASE + '/listings/?q=zzzz-no-match', { waitUntil: 'domcontentloaded' });
  const empty = await page.locator('main').innerText();
  if (!/No active listings matched 'zzzz-no-match'/.test(empty)) throw new Error('empty search state missing');
  if (/Toronto|Brampton/i.test(empty)) throw new Error('empty search widened to Toronto or Brampton');
  await page.getByRole('link', { name: 'Clear filters' }).first().click();
  await page.waitForURL(/\/listings\/?$/);
  const resetCity = await page.locator('select[aria-label="City / municipality / county"]').inputValue();
  if (resetCity !== 'London') throw new Error('clear filters did not restore London');
}

async function main() {
  await run(process.execPath, ['--test', 'tests/r54-preflight.test.mjs', 'tests/r55-card-attribution.test.mjs']);
  if (!fs.existsSync(path.join(ROOT, '.next', 'BUILD_ID'))) {
    throw new Error('npm run build:next must finish before npm run preflight');
  }
  const executablePath = chromePath();
  if (!executablePath) throw new Error('Chrome is required for the preflight layout gate');
  const env = {
    ...process.env,
    AMPRE_IDX_TOKEN: '',
    PRIME_TEST_MODE: '1',
    PRIME_PREFLIGHT_FIXTURES: '1',
    PORT: String(PORT),
  };
  if (!preflightFixturesEnabled(env)) throw new Error('preflight fixtures stayed disabled');
  const nextBin = path.join(ROOT, 'node_modules', '.bin', 'next');
  const server = spawn(nextBin, ['start', '--hostname', 'localhost', '--port', String(PORT)], {
    cwd: ROOT,
    env,
    stdio: 'inherit',
  });
  try {
    await waitForHealth();
    const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
    try {
      for (const width of WIDTHS) {
        for (const route of ROUTES) {
          await withPage(browser, width, async (page, errors) => {
            await assertLayout(page, route, width);
            if (errors.length) throw new Error(route + ' at ' + width + 'px console error: ' + errors[0]);
          });
        }
        await withPage(browser, width, async (page, errors) => {
          await assertListingsControls(page, width);
          if (errors.length) throw new Error('listings controls at ' + width + 'px console error: ' + errors[0]);
        });
      }
      await withPage(browser, 1280, async (page, errors) => {
        await assertSearchFlows(page);
        if (errors.length) throw new Error('listings search flow console error: ' + errors[0]);
      });
      await withPage(browser, 1280, async (page, errors) => {
        await page.goto(BASE + '/sellers/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        const seller = await page.evaluate(() => {
          const form = document.querySelector('#seller-value, .seller-value-lead, .valuation-steps');
          const footer = document.querySelector('.site-footer, footer');
          return {
            form: form ? form.textContent || '' : '',
            footer: footer ? footer.textContent || '' : '',
          };
        });
        if (!seller.form) throw new Error('sellers valuation form section missing');
        if (/Villagewalk/.test(seller.form)) throw new Error('sellers valuation form still shows the London office address');
        if (!/Villagewalk/.test(seller.footer)) throw new Error('footer is missing the brokerage office address');
        if (errors.length) throw new Error('sellers page console error: ' + errors[0]);
      });
    } finally {
      await browser.close();
    }
  } finally {
    server.kill('SIGTERM');
  }
  console.log('PREFLIGHT PASS');
}

main().catch(error => {
  console.error(error && error.message ? error.message : error);
  process.exitCode = 1;
});
