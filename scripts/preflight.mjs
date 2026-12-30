import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { preflightFixturesEnabled } from '../lib/preflight-fixtures.mjs';
import { newSubmarketPaths } from '../lib/submarkets.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PORT = Number(process.env.PREFLIGHT_PORT || 3064);
const BASE = 'http://localhost:' + PORT;
const ROUTES = ['/', '/listings/', '/buy/', '/sell/', '/sellers/', '/home-valuation/', '/areas/', '/testimonials/', '/contact/', '/contact-us/', '/market-insights/', '/our-team/', '/buyers/', '/account/'];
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

async function withPage(browser, width, fn, height) {
  const page = await browser.newPage({ viewport: { width, height: height || (width <= 390 ? 844 : 1100) } });
  const errors = [];
  page.on('pageerror', error => errors.push(String(error && error.message || error)));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', response => {
    if (response.status() === 429) errors.push('429 ' + response.url());
  });
  await page.addInitScript(() => {
    window.__primeCsp = [];
    document.addEventListener('securitypolicyviolation', event => {
      window.__primeCsp.push(String(event.violatedDirective || '') + ' ' + String(event.blockedURI || ''));
    });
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
    const images = [...document.images].filter(img => {
      if (img.complete) return false;
      if (img.loading !== 'lazy') return true;
      const rect = img.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 0 && rect.height > 0;
    });
    await Promise.race([
      Promise.all(images.map(img => img.complete ? Promise.resolve() : new Promise(resolve => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
      }))),
      new Promise(resolve => setTimeout(resolve, 8000)),
    ]);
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
    await page.getByRole('button', { name: 'Search', exact: true }).click();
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
  await page.getByRole('link', { name: 'Reset all' }).first().click();
  await page.waitForURL(/\/listings\/?$/);
  const resetCity = await page.locator('select[aria-label="City / municipality / county"]').inputValue();
  if (resetCity !== 'London') throw new Error('clear filters did not restore London');
}

function boxesIntersect(a, b) {
  return Boolean(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
}

async function assertMapSearchEntryLinks(page) {
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await settle(page);
  const homeHrefs = await page.locator('a', { hasText: 'Map Search' }).evaluateAll(nodes => nodes.map(node => node.getAttribute('href') || ''));
  if (!homeHrefs.length || homeHrefs.some(href => !href.includes('/listings/') || !href.includes('view=map'))) {
    throw new Error('homepage Map Search does not open the listings map');
  }
  await page.goto(BASE + '/buyers/', { waitUntil: 'domcontentloaded' });
  await settle(page);
  const buyerHrefs = await page.locator('a', { hasText: 'Map Search' }).evaluateAll(nodes => nodes.map(node => node.getAttribute('href') || ''));
  if (!buyerHrefs.length || buyerHrefs.some(href => !href.includes('/listings/') || !href.includes('view=map'))) {
    throw new Error('buyers Map Search does not open the listings map');
  }
}

async function assertMapSearch(page, errors, viewport, entry) {
  const label = entry + ' at ' + viewport.width + 'x' + viewport.height;
  const response = await page.goto(BASE + entry, { waitUntil: 'domcontentloaded' });
  if (!response || response.status() >= 400) throw new Error(label + ' returned ' + (response && response.status()));
  await page.waitForURL(/\/listings\/?\?.*view=map/);
  await settle(page);
  await page.waitForSelector('[data-map-canvas][data-map-ready="true"]', { timeout: 20000 });
  await page.waitForFunction(() => {
    const host = document.querySelector('[data-map-canvas]');
    const map = host && host.__primeMap;
    if (!map || !map.loaded()) return false;
    const tiles = map.getSource('protomaps') || map.getSource('fallback');
    const pills = [...document.querySelectorAll('.map-price-pill')].filter(node => {
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
    return Boolean(tiles && pills.length);
  }, null, { timeout: 20000 });
  const metrics = await page.evaluate(() => {
    const box = node => {
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      return { width: rect.width, height: rect.height, top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
    };
    const inside = (inner, outer) => Boolean(inner && outer
      && inner.left >= outer.left - 0.5
      && inner.right <= outer.right + 0.5
      && inner.top >= outer.top - 0.5
      && inner.bottom <= outer.bottom + 0.5);
    const host = document.querySelector('[data-map-canvas]');
    const canvas = document.querySelector('.maplibregl-canvas, canvas');
    const hostBox = box(host);
    const pills = [...document.querySelectorAll('.map-price-pill')].map(node => box(node)).filter(item => item && item.width > 0 && item.height > 0);
    const attrib = box(document.querySelector('.maplibregl-ctrl-attrib') || document.querySelector('.maplibregl-ctrl-bottom-right'));
    const attribButton = box(document.querySelector('.maplibregl-ctrl-attrib-button'));
    const disclaimer = [...document.querySelectorAll('.fine-print p, .legal-fine-print p, p')].find(node => /deemed reliable/i.test(node.textContent || ''));
    return {
      host: hostBox,
      canvas: box(canvas),
      panel: box(document.querySelector('[data-map-panel]')),
      toggle: box([...document.querySelectorAll('.view-toggle')].find(node => node.getBoundingClientRect().width > 0) || null),
      search: box(document.querySelector('input[aria-label="Search listings"]')),
      overflow: document.documentElement.scrollWidth > window.innerWidth + 0.5,
      pills,
      pillsInside: pills.every(pill => inside(pill, hostBox)),
      attrib,
      attribButton,
      attribInside: inside(attrib, hostBox) && (!attribButton || inside(attribButton, hostBox)),
      disclaimer: box(disclaimer),
      list: box(document.querySelector('.search-split.is-map .search-list')),
      style: host && host.getAttribute('data-map-style'),
      csp: window.__primeCsp || [],
      canvasInView: Boolean(hostBox && hostBox.bottom > 0 && hostBox.top < window.innerHeight && hostBox.height > 0),
    };
  });
  const minHeight = viewport.width <= 390 ? 480 : 300;
  if (!metrics.host || metrics.host.height < minHeight) throw new Error(label + ' map container height is ' + (metrics.host && metrics.host.height));
  if (!metrics.host || metrics.host.width < 320) throw new Error(label + ' map container width is ' + (metrics.host && metrics.host.width));
  if (!metrics.canvas || metrics.canvas.height < minHeight || metrics.canvas.width < 320) {
    throw new Error(label + ' map canvas is missing a visible box');
  }
  if (!metrics.pills.length) throw new Error(label + ' rendered no price-pill markers');
  if (!metrics.pillsInside) throw new Error(label + ' price-pill markers left the map container');
  if (!metrics.attribInside) throw new Error(label + ' MapLibre attribution is not fully inside the map container');
  if (metrics.attrib && metrics.disclaimer && boxesIntersect(metrics.attrib, metrics.disclaimer)) {
    throw new Error(label + ' MapLibre attribution overlaps the PropTx disclaimer');
  }
  if (!metrics.style) throw new Error(label + ' map style did not mount');
  if (viewport.width <= 390 && !metrics.canvasInView) throw new Error(label + ' map is not visible in the phone viewport');
  if (metrics.overflow) throw new Error(label + ' has horizontal overflow');
  if (!metrics.search || metrics.search.width < 120) throw new Error(label + ' search control is missing');
  if (!metrics.toggle || metrics.toggle.width < 80) throw new Error(label + ' Map/List toggle is missing');
  if (metrics.csp.length) throw new Error(label + ' CSP violation: ' + metrics.csp[0]);
  if (viewport.width >= 1280) {
    if (!metrics.list || metrics.list.width < 280) throw new Error(label + ' desktop split list is missing');
    if (!metrics.host || metrics.host.width < metrics.list.width) throw new Error(label + ' desktop map is not the wider split pane');
  }
  if (viewport.width <= 390) {
    await page.locator('.map-price-pill').first().click();
    await page.waitForSelector('.map-preview', { timeout: 5000 });
    const preview = await page.locator('.map-preview').innerText();
    if (!/Synthetic|Fixture Avenue|Synthetic Street|Fixture Byron/.test(preview)) {
      throw new Error(label + ' price pill tap did not open a synthetic listing preview');
    }
    const previewBox = await page.locator('.map-preview').boundingBox();
    if (!previewBox || previewBox.height < 80 || previewBox.width < 200) {
      throw new Error(label + ' listing preview card is not visible');
    }
    if (previewBox.y < 0 || previewBox.y + previewBox.height > viewport.height + 1) {
      throw new Error(label + ' listing preview card is outside the phone viewport');
    }
    const bannerBox = await page.locator('.consent-banner').boundingBox();
    if (bannerBox && boxesIntersect(
      { left: previewBox.x, right: previewBox.x + previewBox.width, top: previewBox.y, bottom: previewBox.y + previewBox.height },
      { left: bannerBox.x, right: bannerBox.x + bannerBox.width, top: bannerBox.y, bottom: bannerBox.y + bannerBox.height },
    )) {
      throw new Error(label + ' listing preview card is covered by the cookie banner');
    }
    const bar = await page.locator('.context-bar, .proto-mobile-bar').first().boundingBox();
    if (bar && boxesIntersect(
      { left: previewBox.x, right: previewBox.x + previewBox.width, top: previewBox.y, bottom: previewBox.y + previewBox.height },
      { left: bar.x, right: bar.x + bar.width, top: bar.y, bottom: bar.y + bar.height },
    )) {
      throw new Error(label + ' listing preview card overlaps the mobile bottom bar');
    }
  }
  if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
}

async function assertConsentGeometry(browser) {
  const routes = ['/sellers/', '/buyers/', '/contact-us/'];
  const primary = {
    '/sellers/': 'button[type="submit"]',
    '/buyers/': 'button[type="submit"]',
    '/contact-us/': 'button[type="submit"]',
  };
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    for (const route of routes) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const geometry = await page.evaluate(() => {
          const visible = node => {
            if (!node) return null;
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return null;
            const rect = node.getBoundingClientRect();
            if (rect.width < 1 || rect.height < 1) return null;
            return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height };
          };
          const banner = visible(document.querySelector('.consent-banner'));
          const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar', '.page-mobile-actions']
            .map(sel => ({ sel, box: visible(document.querySelector(sel)) }))
            .filter(item => item.box);
          return { banner, bars, width: window.innerWidth, height: window.innerHeight };
        });
        if (!geometry.banner) throw new Error(route + ' cookie banner missing at ' + viewport.width + 'x' + viewport.height);
        if (viewport.width <= 768) {
          for (const bar of geometry.bars) {
            if (boxesIntersect(geometry.banner, bar.box)) {
              throw new Error(route + ' cookie banner overlaps ' + bar.sel + ' at ' + viewport.width + 'x' + viewport.height);
            }
          }
        }
        if (viewport.width >= 769) {
          if (geometry.banner.width < geometry.width - 2) throw new Error(route + ' desktop cookie banner is not a full-width slim bar');
          if (geometry.height - geometry.banner.bottom > 2) throw new Error(route + ' desktop cookie banner is not docked at the bottom');
          if (geometry.banner.height > 88) throw new Error(route + ' desktop cookie banner is taller than a slim bar');
        }
        const button = page.locator(primary[route]).first();
        if (!(await button.count())) throw new Error(route + ' primary form button missing');
        await button.scrollIntoViewIfNeeded();
        const hit = await button.evaluate(node => {
          const rect = node.getBoundingClientRect();
          const x = rect.left + rect.width / 2;
          const y = rect.top + rect.height / 2;
          const top = document.elementFromPoint(x, y);
          const banner = document.querySelector('.consent-banner');
          const bannerRect = banner ? banner.getBoundingClientRect() : null;
          const covered = bannerRect && rect.left < bannerRect.right && rect.right > bannerRect.left && rect.top < bannerRect.bottom && rect.bottom > bannerRect.top;
          return {
            clear: Boolean(top && (top === node || node.contains(top))),
            covered: Boolean(covered),
            tag: top ? top.tagName : '',
          };
        });
        if (hit.covered || !hit.clear) throw new Error(route + ' primary button is blocked by the cookie banner at ' + viewport.width + 'x' + viewport.height);
        if (errors.length) throw new Error(route + ' consent geometry console error: ' + errors[0]);
      }, viewport.height);
    }
  }
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/sellers/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const step = await page.evaluate(() => {
        const box = node => {
          if (!node) return null;
          const rect = node.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
        };
        const bannerNode = document.querySelector('.consent-banner');
        const shell = document.querySelector('.prime-app-shell');
        const next = [...document.querySelectorAll('button')].find(node => /Next: where should we send it/.test(node.textContent || ''));
        return {
          height: window.innerHeight,
          shellBottom: shell ? shell.getBoundingClientRect().bottom : window.innerHeight,
          banner: box(bannerNode),
          heading: box(document.querySelector('.step-progress')),
          address: box(document.querySelector('input[name="address"]')),
          type: box(document.querySelector('select[name="assetClass"]')),
          next: box(next),
        };
      });
      const label = viewport.width + 'x' + viewport.height;
      for (const [name, rect] of [['heading', step.heading], ['address', step.address], ['property type', step.type], ['Next button', step.next]]) {
        if (!rect) throw new Error('sellers Step 1 ' + name + ' missing at ' + label);
        if (rect.top < 0 || rect.bottom > step.height) throw new Error('sellers Step 1 ' + name + ' is not fully visible at ' + label);
        if (rect.bottom > step.shellBottom + 1) throw new Error('sellers Step 1 ' + name + ' is clipped by the reserved cookie viewport at ' + label);
        if (boxesIntersect(rect, step.banner)) throw new Error('sellers Step 1 ' + name + ' intersects the cookie banner at ' + label);
      }
      if (errors.length) throw new Error('sellers consent fold console error: ' + errors[0]);
    }, viewport.height);
  }
}

async function assertSyntheticListingLayout(browser) {
  const artifactDir = fs.existsSync('/opt/cursor/artifacts') ? '/opt/cursor/artifacts' : path.join(ROOT, 'tmp-artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });
  await withPage(browser, 1440, async (page, errors) => {
    const response = await page.goto(BASE + '/synthetic-listing/', { waitUntil: 'domcontentloaded' });
    if (!response || response.status() >= 400) throw new Error('synthetic listing desktop returned ' + (response && response.status()));
    await settle(page);
    if (await page.locator('.consent-banner button', { hasText: 'Accept' }).count()) {
      await page.locator('.consent-banner button', { hasText: 'Accept' }).click();
      await page.waitForTimeout(200);
    }
    const layout = await page.evaluate(() => {
      const main = document.querySelector('[data-listing-main="true"]');
      const aside = document.querySelector('[data-lead-card="true"]');
      const tabs = [...document.querySelectorAll('[data-lead-tabs="true"] [role="tab"]')];
      const photos = [...document.querySelectorAll('.listing-mosaic img')].filter(img => {
        const rect = img.getBoundingClientRect();
        return rect.width > 40 && rect.height > 40;
      });
      const tabBoxes = tabs.map(tab => tab.getBoundingClientRect());
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        mainWidth: main ? main.getBoundingClientRect().width : 0,
        asideWidth: aside ? aside.getBoundingClientRect().width : 0,
        asidePosition: aside ? getComputedStyle(aside.parentElement).position : '',
        photos: photos.length,
        remarks: Boolean(document.querySelector('[data-public-remarks="true"]')?.textContent?.includes('Bright detached family home')),
        tabs: Boolean(document.querySelector('[data-jump-tabs="true"]')),
        specs: Boolean(document.querySelector('[data-spec-strip="true"]')),
        details: Boolean(document.querySelector('[data-property-details="true"]')),
        rooms: Boolean(document.querySelector('[data-room-table="true"] table')),
        mortgage: Boolean(document.querySelector('[data-mortgage="true"]')),
        similar: document.querySelectorAll('[data-similar-homes="true"] .listing-card').length,
        tabSideBySide: tabBoxes.length === 2 && Math.abs(tabBoxes[0].top - tabBoxes[1].top) < 4 && tabBoxes[1].left >= tabBoxes[0].right - 1,
        radios: document.querySelectorAll('.listing-lead-card input[type="radio"]').length,
        dayClip: (() => {
          const card = document.querySelector('[data-lead-card="true"]');
          const chips = [...document.querySelectorAll('.day-strip button')];
          if (!card || chips.length < 3) return true;
          const edge = card.getBoundingClientRect().right;
          return chips.some(chip => chip.getBoundingClientRect().right > edge + 1);
        })(),
      };
    });
    if (layout.overflow) throw new Error('synthetic listing desktop has horizontal overflow');
    if (layout.mainWidth < 680) throw new Error('synthetic listing main column is ' + layout.mainWidth);
    if (layout.asideWidth < 340) throw new Error('synthetic listing lead card is ' + layout.asideWidth);
    if (layout.asidePosition !== 'sticky') throw new Error('synthetic listing lead card is not sticky');
    if (layout.photos < 4) throw new Error('synthetic listing mosaic shows ' + layout.photos + ' photos');
    const thumbsVisible = await page.locator('.listing-thumbs').evaluate(node => getComputedStyle(node).display !== 'none').catch(() => false);
    if (thumbsVisible) throw new Error('synthetic listing desktop still shows the thumbnail strip under the mosaic');
    if (!layout.remarks || !layout.tabs || !layout.specs || !layout.details || !layout.rooms || !layout.mortgage) {
      throw new Error('synthetic listing desktop is missing a required section');
    }
    if (layout.similar < 3) throw new Error('synthetic listing similar homes are not photo cards');
    if (!layout.tabSideBySide || layout.radios) throw new Error('synthetic listing lead tabs are stacked');
    if (layout.dayClip) throw new Error('synthetic listing desktop date chip clips the lead card');
    if (errors.length) throw new Error('synthetic listing desktop console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r63_synthetic_listing_desktop_1440.png'), fullPage: true });
    await page.screenshot({ path: path.join(artifactDir, 'r64_synthetic_listing_desktop_1440.png'), fullPage: true });
  }, 900);
  await withPage(browser, 390, async (page, errors) => {
    const response = await page.goto(BASE + '/synthetic-listing/', { waitUntil: 'domcontentloaded' });
    if (!response || response.status() >= 400) throw new Error('synthetic listing mobile returned ' + (response && response.status()));
    await settle(page);
    const bannerOpen = await page.locator('.consent-banner').count();
    if (bannerOpen) {
      const stacked = await page.evaluate(() => {
        const banner = document.querySelector('.consent-banner');
        const bar = document.querySelector('.listing-mobile-bar');
        if (!banner || !bar) return { barVisible: false, overlap: true };
        const bannerBox = banner.getBoundingClientRect();
        const barBox = bar.getBoundingClientRect();
        const barVisible = getComputedStyle(bar).display !== 'none' && barBox.height >= 44;
        const overlap = bannerBox.bottom > barBox.top + 1 && bannerBox.top < barBox.bottom - 1;
        return { barVisible, overlap, bannerBottom: bannerBox.bottom, barTop: barBox.top };
      });
      if (!stacked.barVisible) throw new Error('mobile listing action bar hid while the cookie notice was open');
      if (stacked.overlap) throw new Error('mobile listing action bar overlaps the cookie notice');
      await page.locator('.consent-banner button', { hasText: 'Accept' }).click();
      await page.waitForTimeout(200);
    }
    const layout = await page.evaluate(() => {
      const bar = document.querySelector('[data-mobile-bar="true"]');
      const rect = bar ? bar.getBoundingClientRect() : null;
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        barVisible: Boolean(bar && getComputedStyle(bar).display !== 'none' && rect && rect.height >= 44),
        counter: Boolean(document.querySelector('.listing-counter')),
        heroWidth: document.querySelector('.listing-hero')?.getBoundingClientRect().width || 0,
        barWrap: [...document.querySelectorAll('.listing-mobile-bar a')].some(link => {
          const style = getComputedStyle(link);
          return style.whiteSpace !== 'nowrap' || link.scrollWidth > link.clientWidth + 1;
        }),
        dayColumns: (() => {
          const chips = [...document.querySelectorAll('.day-strip button')].slice(0, 3);
          if (chips.length < 3) return false;
          const tops = chips.map(chip => chip.getBoundingClientRect().top);
          return Math.max(...tops) - Math.min(...tops) < 4;
        })(),
        timeColumns: (() => {
          const chips = [...document.querySelectorAll('.time-strip button')];
          if (chips.length < 3) return false;
          const tops = chips.map(chip => chip.getBoundingClientRect().top);
          return Math.max(...tops) - Math.min(...tops) < 4;
        })(),
      };
    });
    if (layout.overflow) throw new Error('synthetic listing mobile has horizontal overflow');
    if (!layout.barVisible) throw new Error('synthetic listing mobile action bar is missing');
    if (!layout.counter) throw new Error('synthetic listing mobile photo counter is missing');
    if (layout.heroWidth < 380) throw new Error('synthetic listing mobile gallery is not full bleed');
    if (layout.barWrap) throw new Error('synthetic listing mobile action bar wraps');
    if (!layout.dayColumns || !layout.timeColumns) throw new Error('synthetic listing mobile date or time chips are not a 3-column row');
    if (errors.length) throw new Error('synthetic listing mobile console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r63_synthetic_listing_mobile_390.png'), fullPage: true });
    await page.screenshot({ path: path.join(artifactDir, 'r64_synthetic_listing_mobile_390.png'), fullPage: true });
  }, 844);
}

async function compositeMapShot(browser, shot, canvasShot, x, y, reserve) {
  const pagePng = fs.readFileSync(shot).toString('base64');
  const mapPng = fs.readFileSync(canvasShot).toString('base64');
  const page = await browser.newPage();
  try {
    const dataUrl = await page.evaluate(async ({ pagePng, mapPng, x, y, reserve }) => {
      const load = src => new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('screenshot decode failed'));
        image.src = src;
      });
      const pageImage = await load('data:image/png;base64,' + pagePng);
      const mapImage = await load('data:image/png;base64,' + mapPng);
      const canvas = document.createElement('canvas');
      canvas.width = pageImage.width;
      canvas.height = pageImage.height;
      const context = canvas.getContext('2d');
      context.drawImage(pageImage, 0, 0);
      const width = Math.min(mapImage.width, pageImage.width - x);
      const height = Math.min(mapImage.height, pageImage.height - y - reserve);
      if (width > 0 && height > 0) context.drawImage(mapImage, 0, 0, width, height, x, y, width, height);
      return canvas.toDataURL('image/png');
    }, { pagePng, mapPng, x, y, reserve });
    fs.writeFileSync(shot, Buffer.from(dataUrl.split(',')[1], 'base64'));
  } finally {
    await page.close();
  }
}

async function assertWave3(browser) {
  const artifactDir = fs.existsSync('/opt/cursor/artifacts') ? '/opt/cursor/artifacts' : path.join(ROOT, 'tmp-artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });
  const shots = [
    ['/buyers/', 'buyers'],
    ['/sellers/', 'sellers'],
    ['/market-insights/', 'market_insights'],
    ['/contact-us/', 'contact_us'],
    ['/account/', 'account'],
  ];
  for (const viewport of [{ width: 1440, height: 900, name: 'desktop_1440' }, { width: 390, height: 844, name: 'mobile_390' }]) {
    for (const [route, slug] of shots) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const decline = page.getByRole('button', { name: 'Decline' });
        if (await decline.count()) await decline.click().catch(() => {});
        let contactMap = null;
        if (route === '/contact-us/') {
          const map = page.locator('.contact-office-map');
          if (await map.count()) {
            await map.scrollIntoViewIfNeeded();
            const handle = await map.elementHandle();
            const frame = handle ? await handle.contentFrame() : null;
            if (frame) await frame.waitForLoadState('load').catch(() => {});
            await page.waitForTimeout(2500);
            const mapShot = path.join(artifactDir, 'r65_contact_map_' + viewport.name + '.png');
            await map.screenshot({ path: mapShot });
            contactMap = await page.evaluate(() => {
              const node = document.querySelector('.contact-office-map');
              const rect = node.getBoundingClientRect();
              return { x: Math.round(rect.left + window.scrollX), y: Math.round(rect.top + window.scrollY) };
            });
            contactMap.shot = mapShot;
            await page.evaluate(() => {
              const shell = document.querySelector('.prime-app-shell');
              if (shell && shell.scrollHeight > shell.clientHeight + 1) shell.scrollTo(0, 0);
              else window.scrollTo(0, 0);
            });
          }
        }
        const layout = await page.evaluate(() => {
          const heading = document.querySelector('h1');
          const rect = heading ? heading.getBoundingClientRect() : null;
          return {
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            heading: heading ? (heading.textContent || '').trim() : '',
            headingTop: rect ? rect.top : null,
            headingWidth: rect ? rect.width : 0,
          };
        });
        if (layout.overflow) throw new Error(route + ' at ' + viewport.width + 'px has horizontal overflow: ' + layout.scrollWidth + ' > ' + layout.innerWidth);
        if (!layout.heading) throw new Error(route + ' is missing a visible page heading');
        if (layout.headingWidth < 120 || layout.headingTop == null || layout.headingTop > viewport.height) {
          throw new Error(route + ' heading hierarchy is not clear at ' + viewport.width + 'px');
        }
        if (errors.length) throw new Error(route + ' at ' + viewport.width + 'px console error: ' + errors[0]);
        const shot = path.join(artifactDir, 'r65_' + slug + '_' + viewport.name + '.png');
        await page.screenshot({ path: shot, fullPage: true });
        if (contactMap) await compositeMapShot(browser, shot, contactMap.shot, contactMap.x, contactMap.y, 0);
      }, viewport.height);
    }
  }
  for (const route of ['/listings/', '/featured-listings/']) {
    await withPage(browser, 1280, async (page, errors) => {
      await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
      await settle(page);
      const toggles = await page.locator('.view-toggle').count();
      if (toggles !== 1) throw new Error(route + ' should show one List and Map toggle, found ' + toggles);
      const filters = page.locator('button.listings-filters-toggle');
      if (await filters.count() && await filters.isVisible()) await filters.click();
      const more = page.locator('button.listings-more-toggle');
      if (await more.count() && await more.isVisible()) await more.click();
      const openHouse = await page.evaluate(() => {
        const label = document.querySelector('.listings-open-house');
        const input = label ? label.querySelector('input') : null;
        const mark = label ? (label.querySelector('.open-house-switch') || input) : null;
        if (!label || !input || !mark) return null;
        const box = label.getBoundingClientRect();
        const check = mark.getBoundingClientRect();
        const style = getComputedStyle(label);
        return {
          direction: style.flexDirection,
          align: style.alignItems,
          gap: style.gap,
          midDelta: Math.abs((check.top + check.height / 2) - (box.top + box.height / 2)),
          checkRight: check.right,
          labelLeft: box.left,
        };
      });
      if (!openHouse) throw new Error(route + ' is missing the Open Houses Only control');
      if (openHouse.direction !== 'row' || openHouse.align !== 'center') throw new Error(route + ' Open Houses Only is not inline with its label');
      if (openHouse.midDelta > 8) throw new Error(route + ' Open Houses Only checkbox is not aligned beside its label');
      if (errors.length) throw new Error(route + ' filter polish console error: ' + errors[0]);
    });
  }
}

async function assertWave4(browser) {
  const artifactDir = fs.existsSync('/opt/cursor/artifacts') ? '/opt/cursor/artifacts' : path.join(ROOT, 'tmp-artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });
  const shots = [
    ['/waterfront/', 'waterfront'],
    ['/farms/', 'farms'],
    ['/commercial/', 'commercial'],
    ['/investing/', 'investing'],
    ['/recreational/', 'recreational'],
    ['/new-development/', 'new_development'],
    ['/new-development/landings-port-stanley/', 'new_development_detail'],
    ['/agents/', 'agents'],
    ['/our-team/justin-konikow/', 'agent_justin'],
    ['/communities/', 'communities'],
    ['/communities/london/', 'communities_slug'],
    ['/london/byron/', 'community_section'],
    ['/commercial/guides/commercial-property-sale-preparation/', 'community_leaf'],
    ['/sold/', 'sold'],
    ['/sold/agents/', 'sold_agents'],
    ['/blog/', 'blog'],
    ['/blog/tips-for-first-time-homebuyers/', 'blog_post'],
    ['/testimonials/', 'testimonials'],
    ['/about/', 'about'],
    ['/accreditations/', 'accreditations'],
    ['/join/', 'join'],
    ['/alerts/', 'alerts'],
    ['/buyer-checklist/', 'buyer_checklist'],
    ['/seller-prep-checklist/', 'seller_prep_checklist'],
    ['/this-page-is-not-on-the-site/', 'not_found'],
  ];
  for (const viewport of [{ width: 1440, height: 900, name: 'desktop_1440' }, { width: 390, height: 844, name: 'mobile_390' }]) {
    for (const [route, slug] of shots) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const decline = page.getByRole('button', { name: 'Decline' });
        if (await decline.count()) await decline.click().catch(() => {});
        const layout = await page.evaluate(() => {
          const heading = document.querySelector('h1');
          const hero = [...document.querySelectorAll('img')].find(img => {
            const rect = img.getBoundingClientRect();
            const src = img.getAttribute('src') || '';
            return rect.width > 80 && rect.height > 80 && src && !/placeholder|data:image\/svg/i.test(src);
          });
          const footer = document.querySelector('footer, .site-footer');
          const footerTop = footer ? footer.getBoundingClientRect().top + window.scrollY : document.body.scrollHeight;
          const cta = [...document.querySelectorAll('form, a.button, button, a[href*="contact"], a[href^="tel:"]')].find(node => {
            const rect = node.getBoundingClientRect();
            return rect.top + window.scrollY < footerTop && rect.width > 0 && rect.height > 0;
          });
          const forms = [...document.querySelectorAll('form, .inquiry-form, .lead-form, #area-alert, #vip-access, #agent-contact')];
          const addressInForm = forms.some(node => /302-200 Villagewalk Boulevard/.test(node.textContent || ''));
          const taps = [...document.querySelectorAll('button, a.button, input, select, textarea, .wave4-hero-actions a, .project-card a.button, .agent-directory-card a.button')].filter(node => {
            const rect = node.getBoundingClientRect();
            const style = getComputedStyle(node);
            const type = (node.getAttribute('type') || '').toLowerCase();
            if (type === 'checkbox' || type === 'radio' || type === 'hidden') return false;
            if (node.closest('.maplibregl-map, .maplibregl-ctrl, .area-map, .listing-map, [data-map], .map-shell')) return false;
            if (node.getAttribute('aria-hidden') === 'true') return false;
            return rect.width >= 8 && rect.height >= 8 && style.visibility !== 'hidden' && style.display !== 'none' && style.opacity !== '0';
          }).map(node => {
            const rect = node.getBoundingClientRect();
            return { tag: node.tagName, height: rect.height, width: rect.width, text: (node.textContent || node.getAttribute('name') || '').trim().slice(0, 40) };
          });
          return {
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            heading: heading ? (heading.textContent || '').trim() : '',
            hero: hero ? hero.getAttribute('src') : '',
            cta: Boolean(cta),
            addressInForm,
            taps,
          };
        });
        if (layout.overflow) throw new Error(route + ' at ' + viewport.width + 'px has horizontal overflow: ' + layout.scrollWidth + ' > ' + layout.innerWidth);
        if (!layout.heading) throw new Error(route + ' is missing an H1');
        if (!layout.hero) throw new Error(route + ' is missing a visible hero image');
        if (!layout.cta) throw new Error(route + ' is missing a lead CTA above the footer');
        if (layout.addressInForm) throw new Error(route + ' puts the London office address inside a lead form block');
        if (viewport.width === 390) {
          const small = layout.taps.filter(item => item.height < 44 || item.width < 44);
          if (small.length) throw new Error(route + ' has tap targets under 44px: ' + JSON.stringify(small.slice(0, 4)));
        }
        const unexpected = errors.filter(message => !(slug === 'not_found' && /404/.test(message)));
        if (unexpected.length) throw new Error(route + ' at ' + viewport.width + 'px console error: ' + unexpected[0]);
        const shot = path.join(artifactDir, 'r66_' + slug + '_' + viewport.name + '.png');
        await page.screenshot({ path: shot, fullPage: true });
      }, viewport.height);
    }
  }
}

async function assertAreaMap(browser) {
  const artifactDir = fs.existsSync('/opt/cursor/artifacts') ? '/opt/cursor/artifacts' : path.join(ROOT, 'tmp-artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      const response = await page.goto(BASE + '/london/', { waitUntil: 'domcontentloaded' });
      if (!response || response.status() >= 400) throw new Error('london area page returned ' + (response && response.status()));
      await settle(page);
      const decline = page.locator('.consent-banner button', { hasText: 'Decline' });
      if (await decline.count()) await decline.click();
      await page.waitForSelector('[data-board-map="true"] [data-price-pill]', { timeout: 15000 });
      await page.waitForSelector('[data-board-map="true"] [data-map-ready="true"]', { timeout: 15000 });
      await page.waitForFunction(() => {
        const canvas = document.querySelector('[data-board-map="true"] .search-map-canvas');
        const map = canvas && canvas.__primeMap;
        return Boolean(map && map.loaded() && map.areTilesLoaded());
      }, null, { timeout: 15000 });
      const mapBox = await page.evaluate(() => {
        const panel = document.querySelector('[data-board-map="true"] .search-map');
        const rect = panel ? panel.getBoundingClientRect() : null;
        return { height: rect ? rect.height : 0, viewport: window.innerHeight };
      });
      if (mapBox.height < 180 || mapBox.height > mapBox.viewport) {
        throw new Error('london area map height is unusable at ' + viewport.width + 'px: ' + Math.round(mapBox.height));
      }
      await page.evaluate(() => {
        const shell = document.querySelector('.prime-app-shell');
        if (shell && shell.scrollHeight > shell.clientHeight + 1) shell.scrollTo(0, 0);
        else window.scrollTo(0, 0);
        const canvas = document.querySelector('[data-board-map="true"] .search-map-canvas');
        const map = canvas && canvas.__primeMap;
        if (map) {
          map.resize();
          map.triggerRepaint();
        }
      });
      await page.waitForTimeout(600);
      const layout = await page.evaluate(() => {
        const board = document.querySelector('[data-board-map="true"]');
        const map = board && board.querySelector('[data-map-panel="true"]');
        const canvas = map && map.querySelector('.maplibregl-canvas, canvas');
        const list = board && board.querySelector('.search-split.is-map .search-list');
        const toggle = board && [...board.querySelectorAll('.view-toggle')].find(node => node.getBoundingClientRect().width > 0);
        const pills = [...(board ? board.querySelectorAll('[data-price-pill]') : [])];
        const visibleButtons = [...(board ? board.querySelectorAll('button') : [])].filter(node => {
          const style = getComputedStyle(node);
          const box = node.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 2 && box.height > 2;
        });
        const mapBox = map ? map.getBoundingClientRect() : null;
        const canvasBox = canvas ? canvas.getBoundingClientRect() : null;
        const listBox = list ? list.getBoundingClientRect() : null;
        const filters = board && [...board.querySelectorAll('.area-filters-open, .area-more-toggle')].find(node => node.getBoundingClientRect().width > 0);
        return {
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          mapHeight: mapBox ? mapBox.height : 0,
          mapWidth: mapBox ? mapBox.width : 0,
          mapTop: mapBox ? mapBox.top : 9999,
          canvasHeight: canvasBox ? canvasBox.height : 0,
          listWidth: listBox ? listBox.width : 0,
          listDisplay: list ? getComputedStyle(list).display : 'none',
          toggle: Boolean(toggle),
          listButtons: visibleButtons.filter(node => (node.textContent || '').trim() === 'List').length,
          showListings: visibleButtons.some(node => /^(Show listings|Show [\d,]+ homes)$/.test((node.textContent || '').trim())),
          filters: Boolean(filters && filters.getBoundingClientRect().width > 0),
          pills: pills.length,
          hearts: board ? board.querySelectorAll('.listing-card-save').length : 0,
          fixture: /Synthetic Street|Fixture Avenue|Synthetic Brokerage/.test(board ? board.textContent || '' : ''),
        };
      });
      if (layout.overflow) throw new Error('london area map overflowed at ' + viewport.width);
      if (layout.mapHeight < 280 || layout.mapWidth < 280) throw new Error('london area map is missing at ' + viewport.width);
      if (layout.mapTop > viewport.height - 120) throw new Error('london area map is below the first screen at ' + viewport.width);
      if (layout.canvasHeight < 240) throw new Error('london area map canvas is missing at ' + viewport.width);
      if (!layout.toggle) throw new Error('london area Map/List toggle is missing at ' + viewport.width);
      if (layout.listButtons !== 1) throw new Error('london area page shows ' + layout.listButtons + ' List buttons at ' + viewport.width);
      if (!layout.filters) throw new Error('london area filter control is missing at ' + viewport.width);
      if (viewport.width >= 1280 && layout.showListings) throw new Error('london area desktop still shows the mobile Show listings button');
      if (!layout.pills) throw new Error('london area map rendered no price pills at ' + viewport.width);
      if (!layout.hearts) throw new Error('london area cards are missing save hearts at ' + viewport.width);
      if (!layout.fixture) throw new Error('london area page is not showing synthetic fixtures');
      if (viewport.width >= 1280 && (layout.listDisplay === 'none' || layout.listWidth < 280)) {
        throw new Error('london area desktop split list is missing');
      }
      if (errors.length) throw new Error('london area map console error: ' + errors[0]);
      const name = viewport.width >= 1280 ? 'r64_area_map_desktop_1440.png' : 'r64_area_map_mobile_390.png';
      const shot = path.join(artifactDir, name);
      await page.screenshot({ path: shot, fullPage: false });
      const canvas = page.locator('[data-board-map="true"] .search-map-canvas');
      const box = await canvas.boundingBox();
      if (box && box.width > 40 && box.height > 40) {
        const canvasShot = path.join(artifactDir, name.replace(/\.png$/, '_canvas.png'));
        await canvas.screenshot({ path: canvasShot });
        await compositeMapShot(browser, shot, canvasShot, Math.round(box.x), Math.round(box.y), viewport.width <= 390 ? 72 : 0);
        fs.unlinkSync(canvasShot);
      }
      if (viewport.width <= 390) {
        await page.locator('[data-board-map="true"] .map-price-pill').first().click();
        await page.waitForSelector('[data-board-map="true"] .map-preview', { timeout: 5000 });
        const preview = await page.locator('[data-board-map="true"] .map-preview').boundingBox();
        if (!preview || preview.y < 0 || preview.y + preview.height > viewport.height + 1) {
          throw new Error('london area mobile map preview is off screen');
        }
      }
    }, viewport.height);
  }
}

async function assertWave2Search(browser) {
  const artifactDir = fs.existsSync('/opt/cursor/artifacts') ? '/opt/cursor/artifacts' : path.join(ROOT, 'tmp-artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });
  await withPage(browser, 1440, async (page, errors) => {
    const response = await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
    if (!response || response.status() >= 400) throw new Error('listings desktop returned ' + (response && response.status()));
    await settle(page);
    const filters = page.locator('button.listings-filters-toggle');
    if (await filters.count() && await filters.isVisible()) await filters.click();
    const more = page.locator('button.listings-more-toggle');
    if (await more.count()) await more.click();
    const subtype = page.locator('select[aria-label="Property subtype"]');
    if (!(await subtype.isVisible())) throw new Error('desktop more filters did not reveal property subtype');
    const text = await page.locator('main').innerText();
    if (!/Synthetic Street|Fixture Avenue/.test(text)) throw new Error('listings desktop is not showing synthetic fixtures');
    if (/Listing brokerage:/i.test(text)) throw new Error('listings desktop cards still use the brokerage prefix');
    if (errors.length) throw new Error('listings desktop filter console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r64_listings_filters_desktop_1440.png'), fullPage: true });
  }, 900);
  await withPage(browser, 390, async (page, errors) => {
    const response = await page.goto(BASE + '/listings/?view=map', { waitUntil: 'domcontentloaded' });
    if (!response || response.status() >= 400) throw new Error('listings mobile map returned ' + (response && response.status()));
    await settle(page);
    const mapVisible = await page.locator('[data-map-panel="true"]').evaluate(node => {
      const rect = node.getBoundingClientRect();
      return rect.height > 80 && rect.top < window.innerHeight;
    }).catch(() => false);
    if (!mapVisible) throw new Error('listings mobile map is not visible before opening filters');
    const drawerHidden = await page.locator('#listings-filter-panel').evaluate(node => getComputedStyle(node).display === 'none');
    if (!drawerHidden) throw new Error('listings mobile filters stayed open over the map');
    await page.locator('button.listings-filters-toggle').click();
    if (!(await page.locator('select[aria-label="Property subtype"]').isVisible())) {
      throw new Error('listings mobile filter drawer did not open');
    }
    if (errors.length) throw new Error('listings mobile filter console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r64_listings_filters_mobile_390.png'), fullPage: true });
  }, 844);
  await withPage(browser, 1440, async (page, errors) => {
    const response = await page.goto(BASE + '/featured-listings/', { waitUntil: 'domcontentloaded' });
    if (!response || response.status() >= 400) throw new Error('featured listings returned ' + (response && response.status()));
    await settle(page);
    const hero = await page.locator('.featured-hero').innerText();
    if (!/PRIME Featured Listings/.test(hero)) throw new Error('featured listings hero is missing');
    const tabs = await page.locator('.featured-tabs a').allTextContents();
    for (const label of ['All Featured', 'Luxury & Estates', 'Waterfront', 'Residential', 'Farms & Rural', 'Commercial']) {
      if (!tabs.includes(label)) throw new Error('featured listings tab missing: ' + label);
    }
    const cards = await page.locator('[data-listing-card="true"] .listing-card-broker').allTextContents();
    if (cards.some(text => /Listing brokerage:/i.test(text))) throw new Error('featured cards still use the brokerage prefix');
    if (cards.length && !cards.some(text => text.includes('Synthetic Brokerage'))) {
      throw new Error('featured listings preflight is not on synthetic fixtures');
    }
    if (errors.length) throw new Error('featured listings console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r64_featured_listings_desktop_1440.png'), fullPage: true });
  }, 900);
}

async function assertWave5(browser) {
  const artifactDir = fs.existsSync('/opt/cursor/artifacts') ? '/opt/cursor/artifacts' : path.join(ROOT, 'tmp-artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });
  await withPage(browser, 390, async (page, errors) => {
    const response = await page.goto(BASE + '/listings/?view=map', { waitUntil: 'domcontentloaded' });
    if (!response || response.status() >= 400) throw new Error('r67 listings map returned ' + (response && response.status()));
    await settle(page);
    await page.waitForSelector('[data-map-ready="true"]', { timeout: 20000 });
    const layout = await page.evaluate(() => {
      const visibleField = node => {
        if (!node) return false;
        if (node instanceof HTMLInputElement && node.type === 'hidden') return false;
        const style = getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
      };
      const fields = [...document.querySelectorAll('#listings-filter-panel input, #listings-filter-panel select')].filter(visibleField);
      const map = document.querySelector('[data-map-panel="true"]');
      const banner = document.querySelector('.consent-banner');
      const bar = document.querySelector('.context-bar');
      const box = node => {
        if (!node) return null;
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, height: rect.height };
      };
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        fields: fields.length,
        map: box(map),
        banner: box(banner),
        bannerPosition: banner ? getComputedStyle(banner).position : '',
        bar: box(bar),
        fixture: /\$500|Synthetic|Fixture/.test(document.body.innerText) || document.querySelectorAll('.map-price-pill').length > 0,
      };
    });
    if (layout.overflow) throw new Error('r67 listings map overflowed at 390');
    if (layout.fields) throw new Error('r67 listings map still shows filter fields in the initial phone viewport');
    if (!layout.map || layout.map.height < 844 * 0.55) throw new Error('r67 listings map height is ' + (layout.map && layout.map.height));
    if (!layout.map || layout.map.top > 420) throw new Error('r67 listings map top is ' + (layout.map && layout.map.top));
    if (!layout.banner || layout.bannerPosition !== 'fixed') throw new Error('r67 cookie banner is not fixed on listings map');
    if (layout.banner && layout.bar && boxesIntersect(layout.banner, layout.bar)) throw new Error('r67 cookie banner intersects the contact bar on listings map');
    if (!layout.fixture) throw new Error('r67 listings map is not on synthetic fixtures');
    if (errors.length) throw new Error('r67 listings map console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r67_mobile_map_390.png'), fullPage: false });
    await page.screenshot({ path: path.join(artifactDir, 'r67_mobile_map_390_full.png'), fullPage: true });
    await page.locator('button.listings-filters-toggle').click();
    const drawer = await page.evaluate(() => {
      const panel = document.querySelector('#listings-filter-panel');
      const text = panel ? panel.innerText : '';
      return {
        open: panel && getComputedStyle(panel).display !== 'none',
        reset: /\bReset\b/.test(text),
        show: /Show [\d,]+ homes/.test(text),
      };
    });
    if (!drawer.open || !drawer.reset || !drawer.show) throw new Error('r67 listings filter drawer is missing Reset or Show N homes');
    const actionsVisible = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('.listings-sheet-actions a, .listings-sheet-actions button')];
      return buttons.length >= 2 && buttons.every(node => {
        const rect = node.getBoundingClientRect();
        const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return rect.height >= 44 && rect.top >= 0 && rect.bottom <= window.innerHeight && top && (node === top || node.contains(top));
      });
    });
    if (!actionsVisible) throw new Error('r67 listings filter actions are covered or outside the phone viewport');
    const coveredField = await page.evaluate(() => {
      const actions = document.querySelector('.listings-sheet-actions');
      if (!actions) return 'missing actions';
      const bar = actions.getBoundingClientRect();
      const field = [...document.querySelectorAll('#listings-filter-panel input, #listings-filter-panel select')].find(node => {
        const rect = node.getBoundingClientRect();
        return rect.height > 0 && rect.top < bar.bottom && rect.bottom > bar.top && rect.bottom <= window.innerHeight;
      });
      return field ? (field.getAttribute('aria-label') || field.name || 'field') : '';
    });
    if (coveredField) throw new Error('r67 listings filter actions cover ' + coveredField);
    await page.screenshot({ path: path.join(artifactDir, 'r67_listings_filters_open_mobile_390.png'), fullPage: false });
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    const response = await page.goto(BASE + '/london/', { waitUntil: 'domcontentloaded' });
    if (!response || response.status() >= 400) throw new Error('r67 london returned ' + (response && response.status()));
    await settle(page);
    await page.waitForSelector('[data-board-map="true"] [data-map-ready="true"]', { timeout: 20000 });
    const layout = await page.evaluate(() => {
      const map = document.querySelector('[data-map-panel="true"]');
      const rect = map ? map.getBoundingClientRect() : null;
      const mapButton = [...document.querySelectorAll('.area-board .view-toggle button')].find(node => (node.textContent || '').trim() === 'Map');
      const search = document.querySelector('.area-board .area-search-field input');
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        top: rect ? rect.top : 9999,
        height: rect ? rect.height : 0,
        mapButtonRight: mapButton ? mapButton.getBoundingClientRect().right : 9999,
        searchWidth: search ? search.getBoundingClientRect().width : 0,
        fixture: /Synthetic|Fixture|\$500/.test(document.body.innerText) || document.querySelectorAll('.map-price-pill').length > 0,
      };
    });
    if (layout.overflow) throw new Error('r67 london map overflowed at 390');
    if (layout.mapButtonRight > 390) throw new Error('r67 london Map toggle is clipped at ' + layout.mapButtonRight);
    if (layout.searchWidth < 240) throw new Error('r67 london search field is only ' + layout.searchWidth + 'px wide');
    if (layout.top > 420) throw new Error('r67 london map top is ' + layout.top);
    if (layout.height < 844 * 0.5) throw new Error('r67 london map height is ' + layout.height);
    if (!layout.fixture) throw new Error('r67 london map is not on synthetic fixtures');
    if (errors.length) throw new Error('r67 london console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r67_area_map_mobile_390.png'), fullPage: false });
    await page.locator('.area-filters-open').click();
    const drawer = await page.locator('form.area-search.is-open').innerText();
    if (!/\bReset\b/.test(drawer) || !/Show [\d,]+ homes/.test(drawer)) throw new Error('r67 london filter drawer is missing Reset or Show N homes');
    const areaActionsVisible = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('.area-search.is-open .listings-sheet-actions button')];
      return buttons.length >= 2 && buttons.every(node => {
        const rect = node.getBoundingClientRect();
        const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return rect.height >= 44 && rect.top >= 0 && rect.bottom <= window.innerHeight && top && (node === top || node.contains(top));
      });
    });
    if (!areaActionsVisible) throw new Error('r67 london filter actions are covered or outside the phone viewport');
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/synthetic-listing/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.locator('#mortgage').scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: '5% down' }).click();
    const five = await page.locator('#mortgage').innerText();
    if (!/at least/.test(five) || !/land transfer tax/i.test(five)) throw new Error('r67 5% down hid the mortgage estimate');
    await page.getByRole('button', { name: '10% down' }).click();
    const ten = await page.locator('.mortgage-breakdown').innerText();
    if (!/CMHC/.test(ten) || !/land transfer tax/i.test(ten)) throw new Error('r67 10% down did not update CMHC and Ontario LTT');
    await page.locator('button.menu-toggle').click();
    const short = await page.locator('.nav-links.open a, .nav-links.open .btn').evaluateAll(nodes => nodes.filter(node => {
      const rect = node.getBoundingClientRect();
      return rect.height > 0 && rect.height < 44;
    }).map(node => (node.textContent || '').trim()));
    if (short.length) throw new Error('r67 mobile menu tap target under 44px: ' + short[0]);
    await page.keyboard.press('Escape');
    if (errors.length) throw new Error('r67 listing console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r67_mobile_listing_390.png'), fullPage: false });
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const decline = page.locator('.consent-banner button', { hasText: 'Decline' });
    if (await decline.count()) await decline.click();
    const bad = [];
    page.on('response', res => {
      if (res.url().includes('/api/account/saved/') && res.status() >= 400) bad.push(res.status());
    });
    await page.locator('button.listing-card-save').first().click();
    await page.waitForTimeout(400);
    if (bad.length) throw new Error('r67 signed-out save home returned ' + bad[0]);
    if (errors.length) throw new Error('r67 save home console error: ' + errors[0]);
    const sortVisible = await page.locator('select[aria-label="Sort listings"]').evaluate(node => {
      const rect = node.getBoundingClientRect();
      return getComputedStyle(node).display !== 'none' && rect.height >= 44 && rect.width > 0;
    });
    if (!sortVisible) throw new Error('r67 phone list view hid the sort control');
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/buyers/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const box = page.locator('.buyer-prep input[type="checkbox"]').first();
    await box.check();
    if (!(await box.isChecked())) throw new Error('r67 buyers checkbox did not stay checked');
    const notes = page.locator('details.buyer-prep-notes');
    await notes.locator('summary').click();
    if (!(await notes.evaluate(node => (node).open))) throw new Error('r67 buyers accordion did not open');
    await notes.locator('summary').click();
    if (await notes.evaluate(node => (node).open)) throw new Error('r67 buyers accordion did not close');
    if (errors.length) throw new Error('r67 buyers console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/listings/?view=map&beds=9&openHouses=1', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const empty = await page.locator('.listings-map-empty').innerText().catch(() => '');
    if (!/No active listings/.test(empty)) throw new Error('r67 empty map search hid the no-results message');
    if (errors.length) throw new Error('r67 empty map console error: ' + errors[0]);
  }, 844);

  for (const shot of [
    ['/agents/', 1440, 900, 'r67_agents_desktop_1440.png'],
    ['/agents/', 390, 844, 'r67_agents_mobile_390.png'],
    ['/sellers/', 390, 844, 'r67_sellers_mobile_390.png'],
    ['/buyer-checklist/', 390, 844, 'r67_checklist_mobile_390.png'],
    ['/listings/?view=map', 1440, 900, 'r67_listings_desktop_1440.png'],
    ['/london/', 1440, 900, 'r67_area_map_desktop_1440.png'],
  ]) {
    await withPage(browser, shot[1], async (page, errors) => {
      await page.goto(BASE + shot[0], { waitUntil: 'domcontentloaded' });
      await settle(page);
      const decline = page.locator('.consent-banner button', { hasText: 'Decline' });
      if (await decline.count()) await decline.click();
      if (shot[0].includes('view=map') || shot[0] === '/london/') {
        await page.waitForSelector('[data-map-ready="true"]', { timeout: 20000 }).catch(() => {});
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (overflow) throw new Error(shot[0] + ' overflowed at ' + shot[1]);
      if (shot[0] === '/sellers/') {
        const form = await page.locator('.valuation-steps').innerText();
        if (/Villagewalk|302-200/.test(form)) throw new Error('sellers form still shows the London office address');
      }
      if (shot[0] === '/buyer-checklist/') {
        const section = page.locator('details.checklist-section').first();
        if (!(await section.evaluate(node => (node).open))) await section.locator('summary').click();
        const box = section.locator('input[type="checkbox"]').first();
        await box.check();
        if (!(await box.isChecked())) throw new Error('r67 buyer checklist checkbox did not stay checked');
        await box.uncheck();
        if (await box.isChecked()) throw new Error('r67 buyer checklist checkbox did not clear');
      }
      if (errors.length) throw new Error(shot[0] + ' console error: ' + errors[0]);
      await page.screenshot({ path: path.join(artifactDir, shot[3]), fullPage: shot[1] >= 1440 });
    }, shot[2]);
  }

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/listings/?view=map', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.waitForSelector('[data-map-ready="true"]', { timeout: 20000 });
    const split = await page.evaluate(() => {
      const list = document.querySelector('.search-split.is-map .search-list');
      return { display: list ? getComputedStyle(list).display : 'missing', width: list ? list.getBoundingClientRect().width : 0 };
    });
    if (split.display === 'none' || split.width < 280) throw new Error('r67 desktop listings split list is missing');
    if (errors.length) throw new Error('r67 desktop listings console error: ' + errors[0]);
  }, 900);
}

async function assertWave6(browser) {
  const artifactDir = fs.existsSync('/opt/cursor/artifacts') ? '/opt/cursor/artifacts' : path.join(ROOT, 'tmp-artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });
  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/listings/?view=map', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.waitForSelector('[data-map-ready="true"]', { timeout: 20000 });
    const layout = await page.evaluate(() => {
      const menu = document.querySelector('button.menu-toggle');
      const search = document.querySelector('input[aria-label="Search listings"]');
      const banner = document.querySelector('.consent-banner');
      const bar = document.querySelector('.context-bar');
      const placeholder = search ? search.getAttribute('placeholder') || '' : '';
      const clipped = search ? search.scrollWidth > search.clientWidth + 1 && !search.value : false;
      return {
        menu: menu ? menu.getBoundingClientRect() : null,
        menuText: menu ? (menu.textContent || '').trim() : '',
        placeholder,
        clipped,
        bannerHeight: banner ? banner.getBoundingClientRect().height : 0,
        barText: bar ? bar.innerText : '',
        barWrap: bar ? [...bar.querySelectorAll('a')].some(link => link.scrollWidth > link.clientWidth + 1) : true,
        style: document.querySelector('[data-map-canvas="true"]')?.getAttribute('data-map-style') || '',
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      };
    });
    if (!layout.menu || layout.menu.width < 44 || layout.menu.height < 44 || layout.menu.width > 52) throw new Error('r68 menu button is not a 44px icon control');
    if (/Menu/.test(layout.menuText)) throw new Error('r68 menu button still shows the Menu label');
    if (layout.placeholder !== 'Search city, street, or MLS...') throw new Error('r68 search placeholder is ' + layout.placeholder);
    if (layout.clipped) throw new Error('r68 search placeholder is clipped');
    if (layout.bannerHeight > 72) throw new Error('r68 cookie notice is ' + layout.bannerHeight + 'px tall');
    if (!/Watch/.test(layout.barText) || /Ask PRIME to/.test(layout.barText)) throw new Error('r68 mobile bar still wraps the watch label');
    if (layout.barWrap) throw new Error('r68 mobile bar text wraps');
    if (layout.style !== 'voyager' && layout.style !== 'osm' && layout.style !== 'protomaps') throw new Error('r68 map style is ' + layout.style);
    if (layout.overflow) throw new Error('r68 listings map overflowed');
    if (errors.length) throw new Error('r68 listings map console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r68_mobile_map_390.png'), fullPage: false });
    await page.locator('button.listings-filters-toggle').click();
    const sheet = await page.evaluate(() => {
      const head = document.querySelector('.listings-filter-panel.is-open .filter-sheet-head');
      const pills = [...document.querySelectorAll('.listings-filter-panel.is-open .filter-pill')];
      return {
        head: Boolean(head && getComputedStyle(head).display !== 'none'),
        pills: pills.length,
        beds: pills.some(node => (node.textContent || '').trim() === '3+'),
      };
    });
    if (!sheet.head || !sheet.beds || sheet.pills < 6) throw new Error('r68 filter sheet is missing the app header or bed pills');
    await page.screenshot({ path: path.join(artifactDir, 'r68_listings_filters_open_mobile_390.png'), fullPage: false });
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/london/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.waitForSelector('[data-board-map="true"] [data-map-ready="true"]', { timeout: 20000 });
    const placeholder = await page.locator('input[aria-label="Search listings"]').getAttribute('placeholder');
    if (placeholder !== 'Search city, street, or MLS...') throw new Error('r68 london search placeholder is ' + placeholder);
    if (errors.length) throw new Error('r68 london console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r68_area_map_mobile_390.png'), fullPage: false });
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/synthetic-listing/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const tabs = await page.evaluate(() => {
      const nav = document.querySelector('.listing-jump-tabs');
      if (!nav) return { missing: true, clipped: [] };
      const navBox = nav.getBoundingClientRect();
      const clipped = [...nav.querySelectorAll('a')].flatMap(link => {
        const rect = link.getBoundingClientRect();
        const visible = Math.min(rect.right, navBox.right, window.innerWidth) - Math.max(rect.left, navBox.left, 0);
        if (rect.width < 2 || visible < rect.width - 1 || rect.left < -1 || rect.right > window.innerWidth + 1) {
          return [(link.textContent || '').trim()];
        }
        return [];
      });
      return { missing: false, clipped };
    });
    if (tabs.missing) throw new Error('r68 listing jump tabs are missing');
    if (tabs.clipped.length) throw new Error('r68 listing jump tab label is clipped: ' + tabs.clipped.join(', '));
    await page.locator('.listing-jump-tabs a', { hasText: 'Mortgage' }).click();
    await page.waitForTimeout(300);
    const clipped = await page.evaluate(() => {
      const nav = document.querySelector('.listing-jump-tabs');
      const mortgage = document.querySelector('#mortgage');
      const details = mortgage && mortgage.closest('details');
      const summary = details && details.querySelector('summary');
      const heading = summary && getComputedStyle(summary).display !== 'none' ? summary : document.querySelector('#mortgage-estimate-heading');
      if (!heading || !nav) return true;
      return heading.getBoundingClientRect().top < nav.getBoundingClientRect().bottom - 1;
    });
    if (clipped) throw new Error('r68 mortgage heading is clipped by the jump tabs');
    const bar = await page.locator('.listing-mobile-bar').innerText();
    if (!/Book Tour/.test(bar) || /Book Showing/.test(bar)) throw new Error('r68 listing bar labels were not shortened');
    if (errors.length) throw new Error('r68 listing console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r68_mobile_listing_390.png'), fullPage: false });
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/buyer-checklist/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const decline = page.locator('.consent-banner button', { hasText: 'Decline' });
    if (await decline.count()) await decline.click();
    const section = page.locator('details.checklist-section').first();
    if (!(await section.evaluate(node => node.open))) await section.locator('summary').click();
    const row = await page.evaluate(() => {
      const item = document.querySelector('.check-item');
      const input = item ? item.querySelector('input') : null;
      const text = item ? item.querySelector('span') : null;
      if (!item || !input || !text) return null;
      const box = input.getBoundingClientRect();
      const label = text.getBoundingClientRect();
      return { beside: label.left >= box.right - 1, display: getComputedStyle(item).display };
    });
    if (!row || row.display !== 'flex' || !row.beside) throw new Error('r68 checklist checkbox is not beside its label');
    if (errors.length) throw new Error('r68 checklist console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r68_checklist_mobile_390.png'), fullPage: false });
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    if (errors.length) throw new Error('r68 home console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r68_home_mobile_390.png'), fullPage: false });
  }, 844);

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/listings/?view=map', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.waitForSelector('[data-map-ready="true"]', { timeout: 20000 });
    const decline = page.locator('.consent-banner button', { hasText: 'Decline' });
    if (await decline.count()) await decline.click();
    if (errors.length) throw new Error('r68 desktop listings console error: ' + errors[0]);
    await page.screenshot({ path: path.join(artifactDir, 'r68_listings_desktop_1440.png'), fullPage: true });
  }, 900);
}

async function assertWave7(browser) {
  const artifactDir = fs.existsSync('/opt/cursor/artifacts') ? '/opt/cursor/artifacts' : path.join(ROOT, 'tmp-artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });
  const routes = [
    ['/sold/SYNTHLONDON1/', 'sold'],
    ['/listings/', 'list'],
    ['/huron-county/', 'county'],
    ['/listings/SYNTHLONDON1/', 'detail'],
  ];

  async function pageGuards(page, label, width) {
    const state = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      dash: (document.body.innerText || '').includes('\u2014'),
      hero: (() => {
        const hero = document.querySelector('.wave4-hero h1, h1');
        if (!hero) return null;
        const rect = hero.getBoundingClientRect();
        return rect.top < window.innerHeight && rect.bottom > 0 && rect.height > 0;
      })(),
    }));
    if (state.overflow) throw new Error(label + ' has horizontal overflow at ' + width + 'px');
    if (state.dash) throw new Error(label + ' rendered copy contains an em dash');
    if (!state.hero) throw new Error(label + ' is missing a heading or hero above the fold at ' + width + 'px');
  }

  async function tapTargets(page, selector, label) {
    const short = await page.locator(selector).evaluateAll(nodes => nodes.filter(node => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || rect.width <= 0 || rect.height <= 0) return false;
      return rect.height < 44;
    }).map(node => (node.getAttribute('aria-label') || node.textContent || node.tagName).trim().slice(0, 40)));
    if (short.length) throw new Error(label + ' tap target under 44px: ' + short[0]);
  }

  for (const width of [390, 1440]) {
    for (const [route, slug] of routes) {
      await withPage(browser, width, async (page, errors) => {
        const response = await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        if (!response || response.status() >= 400) throw new Error(route + ' returned ' + (response && response.status()));
        await settle(page);
        const decline = page.locator('.consent-banner button', { hasText: 'Decline' });
        if (await decline.count()) await decline.click();
        if (slug === 'county') {
          await page.waitForSelector('[data-listing-card="true"]', { state: 'attached', timeout: 15000 });
        }
        await pageGuards(page, route, width);
        if (slug === 'sold') {
          const gate = await page.locator('[data-sold-gate="member"]').innerText();
          if (!/Member sign-in/.test(gate)) throw new Error('sold detail is missing the member sign-in card');
          if (!/sold price/i.test(gate) || !/Days on market/i.test(gate)) throw new Error('sold detail is missing member benefits');
          if (!/Create a free account/.test(gate)) throw new Error('sold detail is missing the create account path');
          if (/\$[0-9]/.test(gate)) throw new Error('sold detail gate exposed a price');
          const hero = page.locator('.wave4-hero');
          if (!(await hero.count())) throw new Error('sold detail is missing the hero');
          await tapTargets(page, '.sold-gate-form input, .sold-gate-form button, .sold-gate-create a, .wave4-hero .button', 'sold detail');
        }
        if (slug === 'list') {
          const card = page.locator('[data-listing-card="true"]').first();
          if (!(await card.count())) throw new Error('list search has no listing card');
          const box = await card.boundingBox();
          const viewH = width <= 390 ? 844 : 900;
          if (!box || box.y >= viewH) throw new Error('list search card is below the first viewport at ' + width + 'px');
          await tapTargets(page, 'button.listings-filters-toggle, input[aria-label="Search listings"], select[aria-label="Sort listings"]', 'list search');
        }
        if (slug === 'county') {
          const text = await page.locator('body').innerText();
          if (/Nothing is listed in this search right now/.test(text)) throw new Error('Huron County board is still empty');
          if (!(await page.locator('.county-chips a').count())) throw new Error('Huron County board is missing community chips');
          if (!(await page.locator('[data-listing-card="true"]').count())) throw new Error('Huron County board has no listing card');
          await tapTargets(page, '.county-chips a, button.area-filters-open, input[aria-label="Search listings"]', 'Huron County');
        }
        if (slug === 'detail') {
          const mls = page.locator('.listing-mls').first();
          if (!(await mls.count())) throw new Error('listing detail is missing the MLS number');
          const mlsBox = await mls.boundingBox();
          if (!mlsBox || mlsBox.height > 28) throw new Error('listing detail MLS number wraps at ' + width + 'px');
          if (width >= 1440) {
            const sticky = await page.locator('.listing-detail-aside').evaluate(node => getComputedStyle(node).position);
            if (sticky !== 'sticky') throw new Error('listing detail inquiry card is not sticky at 1440px');
            await page.locator('[data-lead-card="true"]').scrollIntoViewIfNeeded();
            await page.evaluate(() => {
              const shell = document.querySelector('.prime-app-shell');
              if (shell && shell.scrollHeight > shell.clientHeight + 1) shell.scrollBy(0, 240);
              else window.scrollBy(0, 240);
            });
            const lead = await page.locator('[data-lead-card="true"]').boundingBox();
            if (!lead || lead.y < 0 || lead.y >= 900) throw new Error('listing detail inquiry card did not stay in view at 1440px');
          }
        }
        if (errors.length) throw new Error(route + ' at ' + width + 'px console error: ' + errors[0]);
        await page.screenshot({ path: path.join(artifactDir, 'r69_' + slug + '_' + width + '.png'), fullPage: false });
      }, width <= 390 ? 844 : 900);
    }
  }

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/featured-listings/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await tapTargets(page, '.featured-tabs a', 'featured listings');
    if (errors.length) throw new Error('featured listings console error: ' + errors[0]);
  }, 844);
}

async function assertWave8(browser) {
  const routes = [
    ['/home-valuation/', 'valuation'],
    ['/account/', 'account'],
    ['/featured-listings/', 'featured'],
    ['/our-team/', 'team'],
    ['/market-insights/', 'insights'],
    ['/contact-us/', 'contact'],
  ];

  async function pageGuards(page, label, width) {
    const state = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      dash: (document.body.innerText || '').includes('\u2014'),
      hero: (() => {
        const hero = document.querySelector('h1');
        if (!hero) return null;
        const rect = hero.getBoundingClientRect();
        return rect.top < window.innerHeight && rect.bottom > 0 && rect.height > 0;
      })(),
    }));
    if (state.overflow) throw new Error(label + ' has horizontal overflow at ' + width + 'px');
    if (state.dash) throw new Error(label + ' rendered copy contains an em dash');
    if (!state.hero) throw new Error(label + ' is missing a heading above the fold at ' + width + 'px');
  }

  async function tapTargets(page, selector, label) {
    const short = await page.locator(selector).evaluateAll(nodes => nodes.filter(node => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || rect.width <= 0 || rect.height <= 0) return false;
      return rect.height < 44;
    }).map(node => (node.getAttribute('aria-label') || node.textContent || node.tagName).trim().slice(0, 40)));
    if (short.length) throw new Error(label + ' tap target under 44px: ' + short[0]);
  }

  for (const width of [390, 1440]) {
    for (const [route, slug] of routes) {
      await withPage(browser, width, async (page, errors) => {
        const response = await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        if (!response || response.status() >= 400) throw new Error(route + ' returned ' + (response && response.status()));
        await settle(page);
        await pageGuards(page, slug, width);
        if (slug === 'valuation') {
          await tapTargets(page, '.valuation-pill-row button, .valuation-step-pills span, .valuation-step-pills button', 'home valuation');
          const valuation = await page.evaluate(() => ({
            hero: Boolean(document.querySelector('.valuation-hero h1')),
            pills: document.querySelectorAll('.valuation-pill-row button').length,
            address: /Villagewalk|302-200/.test((document.querySelector('main') || document.body).innerText || ''),
            formTop: document.querySelector('.valuation-steps') ? document.querySelector('.valuation-steps').getBoundingClientRect().top : 9999,
          }));
          if (!valuation.hero) throw new Error('home valuation is missing the editorial hero');
          if (valuation.pills < 6) throw new Error('home valuation is missing the property type pills');
          if (valuation.address) throw new Error('home valuation shows the London office address');
          if (valuation.formTop >= (width <= 390 ? 844 : 900)) throw new Error('home valuation form is below the fold at ' + width + 'px');
        }
        if (slug === 'account') {
          await tapTargets(page, '.account-tabs button', 'account');
          const account = await page.evaluate(() => ({
            hero: Boolean(document.querySelector('.account-hero img')),
            benefits: document.querySelectorAll('.account-value article').length,
            desk: Boolean(document.querySelector('.account-desk, .account-welcome')),
          }));
          if (!account.hero) throw new Error('account is missing the member hero photograph');
          if (account.benefits < 3) throw new Error('account is missing the member benefit cards');
          if (!account.desk) throw new Error('account desk is missing');
        }
        if (slug === 'featured') {
          await tapTargets(page, '.featured-tabs a', 'featured listings');
          const featured = await page.evaluate(() => {
            const card = document.querySelector('.listing-card');
            const photo = document.querySelector('.featured-hero img');
            return {
              hero: Boolean(document.querySelector('.featured-hero h1')),
              photo: photo ? photo.getAttribute('src') || '' : '',
              cardTop: card ? card.getBoundingClientRect().top : 9999,
            };
          });
          if (!featured.hero) throw new Error('featured listings hero is missing');
          if (!/area-london\.jpg/.test(featured.photo)) throw new Error('featured listings hero is missing the streetscape photograph');
          if (featured.cardTop >= (width <= 390 ? 844 : 900)) throw new Error('featured listing card is below the fold at ' + width + 'px');
        }
        if (slug === 'team') {
          await tapTargets(page, '.team-filters button', 'our team');
          await page.locator('.agent-card img').first().scrollIntoViewIfNeeded();
          const portrait = await page.evaluate(() => {
            const frame = document.querySelector('.agent-card .frame');
            const img = document.querySelector('.agent-card img');
            if (!frame || !img) return null;
            const rect = frame.getBoundingClientRect();
            const style = getComputedStyle(img);
            return {
              ratio: rect.width > 0 ? rect.height / rect.width : 0,
              position: style.objectPosition,
            };
          });
          if (!portrait) throw new Error('our team portrait is missing');
          if (portrait.ratio < 1.15 || portrait.ratio > 1.4) throw new Error('our team portrait is not framed 4/5');
          if (!/50%\s+15%/.test(portrait.position)) throw new Error('our team portrait crop is not 50% 15%');
        }
        if (slug === 'insights') {
          const insights = await page.evaluate(() => ({
            kpis: document.querySelectorAll('.insights-kpis article').length,
            house: [...document.querySelectorAll('.market-insights-page img')].some(img => /sellers-hero|asset-luxury|asset-residential|Brucefield|Driftwood|Pinetree|HULS/i.test(img.getAttribute('src') || '')),
          }));
          if (insights.kpis < 4) throw new Error('market insights is missing the KPI highlight cards');
          if (insights.house) throw new Error('market insights is using a property photo');
        }
        if (slug === 'contact') {
          const contact = await page.evaluate(() => ({
            cards: document.querySelectorAll('.contact-direct a').length,
            map: Boolean(document.querySelector('.contact-office-map')),
            address: /Villagewalk/.test((document.querySelector('.contact-hq') || document.body).innerText || ''),
          }));
          if (contact.cards < 3) throw new Error('contact is missing the direct contact cards');
          if (!contact.map) throw new Error('contact headquarters map is missing');
          if (!contact.address) throw new Error('contact page is missing the brokerage address');
          await tapTargets(page, '.contact-direct a, .contact-consult .button', 'contact');
        }
        if (errors.length) throw new Error(route + ' at ' + width + 'px console error: ' + errors[0]);
      }, width <= 390 ? 844 : 900);
    }
  }

  for (const route of ['/listings/', '/london/']) {
    await withPage(browser, 1440, async (page, errors) => {
      await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
      await settle(page);
      const pills = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll('.listings-quick-chips span, .listings-quick-chips a')];
        return nodes.map(node => {
          const style = getComputedStyle(node);
          return {
            text: (node.textContent || '').trim(),
            display: style.display,
            align: style.alignItems,
            decoration: style.textDecorationLine,
            height: node.getBoundingClientRect().height,
          };
        });
      });
      for (const pill of pills) {
        if (pill.display !== 'flex' && pill.display !== 'inline-flex') throw new Error(route + ' ' + pill.text + ' pill is not vertically centered');
        if (pill.align !== 'center') throw new Error(route + ' ' + pill.text + ' pill text is not centered');
        if (pill.decoration !== 'none') throw new Error(route + ' ' + pill.text + ' pill still has a link underline');
        if (pill.height < 44) throw new Error(route + ' ' + pill.text + ' pill is under 44px');
      }
      if (errors.length) throw new Error(route + ' pill console error: ' + errors[0]);
    }, 900);
  }

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/account/?preview=welcome', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const signedIn = await page.evaluate(() => ({
      homes: Boolean(document.querySelector('[data-saved-homes="true"]')),
      searches: Boolean(document.querySelector('[data-saved-searches="true"]')),
      alerts: Boolean(document.querySelector('[data-price-alerts="true"]')),
    }));
    if (!signedIn.homes || !signedIn.searches || !signedIn.alerts) throw new Error('signed-in account is missing Saved Homes, Saved Searches, or Price Alerts');
    const memberHero = await page.locator('.account-hero h1').innerText();
    if (!/member desk/i.test(memberHero)) throw new Error('signed-in account is missing the member desk hero');
    if (errors.length) throw new Error('signed-in account console error: ' + errors[0]);
  }, 900);
}

async function assertWave9(browser) {
  const routes = ['/listings/SYNTHLONDON1/', '/sold/', '/listings/?view=map', '/london/byron/'];
  for (const width of [390, 900, 1440]) {
    const height = width === 390 ? 844 : 900;
    for (const route of routes) {
      await withPage(browser, width, async (page, errors) => {
        const response = await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        if (!response || response.status() >= 400) throw new Error(route + ' returned ' + (response && response.status()));
        await settle(page);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        if (overflow) throw new Error(route + ' has horizontal overflow at ' + width + 'px');
        if (errors.length) throw new Error(route + ' at ' + width + 'px console error: ' + errors[0]);
      }, height);
    }
  }

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const layout = await page.evaluate(() => {
      const card = document.querySelector('[data-lead-card="true"]');
      const mosaic = document.querySelector('.listing-mosaic');
      const box = card ? card.getBoundingClientRect() : null;
      const mosaicBox = mosaic ? mosaic.getBoundingClientRect() : null;
      const ids = ['overview', 'property-details', 'rooms', 'history', 'schools', 'mortgage', 'comparables', 'map-neighbourhood'];
      return {
        card: box ? { top: box.top, bottom: box.bottom, left: box.left, right: box.right } : null,
        mosaicRight: mosaicBox ? mosaicBox.right : 0,
        missing: ids.filter(id => !document.getElementById(id)),
        attribution: (document.querySelector('.listing-details .listing-card-broker') || {}).textContent || '',
        prefix: /Listing brokerage:/i.test(document.body.innerText || ''),
        fixture: /synthetic fixture/i.test(document.body.innerText || ''),
      };
    });
    if (!layout.card) throw new Error('listing detail inquiry card is missing');
    if (layout.card.top < 0 || layout.card.bottom > 900 || layout.card.left < 0 || layout.card.right > 1440) {
      throw new Error('listing detail inquiry card is outside the 1440x900 viewport: ' + JSON.stringify(layout.card));
    }
    if (layout.card.left < layout.mosaicRight - 8) throw new Error('listing detail inquiry card is not beside the photo mosaic');
    if (layout.missing.length) throw new Error('listing detail is missing sections: ' + layout.missing.join(', '));
    if (!/SYNTHLONDON1, Synthetic Brokerage/.test(layout.attribution)) throw new Error('listing detail attribution is ' + layout.attribution);
    if (layout.prefix) throw new Error('listing detail still uses the brokerage prefix');
    if (!layout.fixture) throw new Error('listing detail is not on the synthetic fixture');
    if (errors.length) throw new Error('listing detail desktop console error: ' + errors[0]);
  }, 900);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const bar = await page.locator('.listing-mobile-bar').innerText();
    if (!/Book Tour/.test(bar)) throw new Error('listing detail phone is missing the Book Tour bar');
    const barBox = await page.locator('.listing-mobile-bar').boundingBox();
    if (!barBox || barBox.height < 44) throw new Error('listing detail Book Tour bar is under 44px');
    if (errors.length) throw new Error('listing detail phone console error: ' + errors[0]);
  }, 844);

  for (const viewport of [{ width: 1440, height: 900 }, { width: 900, height: 900 }, { width: 390, height: 844 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/sold/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const sold = await page.evaluate(() => {
        const preview = document.querySelector('[data-sold-preview="locked"]');
        const text = preview ? preview.innerText : '';
        return {
          preview: Boolean(preview),
          cards: preview ? preview.querySelectorAll('.sold-preview-card').length : 0,
          badges: preview ? [...preview.querySelectorAll('.sold-price-badge')].map(node => (node.textContent || '').trim()) : [],
          price: /\$\s*\d|\d{1,3},\d{3}/.test(text),
          signIn: Boolean(document.querySelector('[data-sold-gate="member"]')),
        };
      });
      if (!sold.preview || sold.cards < 4) throw new Error('sold search preview grid is missing at ' + viewport.width);
      if (sold.badges.length < 4 || sold.badges.some(label => label !== 'Sold price locked')) throw new Error('sold search preview badges are wrong at ' + viewport.width);
      if (sold.price) throw new Error('sold search preview shows a price while signed out at ' + viewport.width);
      if (!sold.signIn) throw new Error('sold search member sign-in is missing at ' + viewport.width);
      if (errors.length) throw new Error('sold search console error: ' + errors[0]);
    }, viewport.height);
  }

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/listings/?view=map', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.waitForSelector('.map-price-pill', { timeout: 20000 });
    await page.locator('.map-list-card').first().hover();
    await page.waitForTimeout(200);
    const synced = await page.locator('.map-price-pill.is-selected').count();
    if (!synced) throw new Error('map search card hover did not select a price pin');
    const split = await page.evaluate(() => {
      const map = document.querySelector('[data-map-panel="true"]');
      const list = document.querySelector('.search-split.is-map .search-list');
      return {
        map: map ? map.getBoundingClientRect().width : 0,
        list: list ? list.getBoundingClientRect().width : 0,
      };
    });
    if (split.list < 280 || split.map < split.list) throw new Error('map search desktop split is off: ' + JSON.stringify(split));
    if (errors.length) throw new Error('map search desktop console error: ' + errors[0]);
  }, 900);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/map-search/', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(/view=map/);
    await settle(page);
    const controls = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll('.view-toggle button, .listings-filters-toggle, .maplibregl-ctrl-zoom-in, .maplibregl-ctrl-zoom-out')];
      return nodes.filter(node => {
        const rect = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return style.display !== 'none' && rect.width > 0 && rect.height > 0;
      }).map(node => ({ text: (node.getAttribute('aria-label') || node.textContent || '').trim().slice(0, 24), height: node.getBoundingClientRect().height, width: node.getBoundingClientRect().width }));
    });
    const short = controls.filter(item => item.height < 44 || item.width < 44);
    if (!controls.length) throw new Error('map search phone controls are missing');
    if (short.length) throw new Error('map search phone control under 44px: ' + JSON.stringify(short[0]));
    await page.locator('.view-toggle button', { hasText: 'List' }).click();
    await page.waitForSelector('.listings-browser:not(.is-map) .listing-card', { timeout: 8000 });
    await page.locator('.view-toggle button', { hasText: 'Map' }).click();
    await page.waitForSelector('.listings-browser.is-map .map-price-pill', { timeout: 15000 });
    await page.locator('.listings-filters-toggle').click();
    if (!(await page.locator('.listings-filter-panel.is-open').count())) throw new Error('map search phone filter sheet did not open');
    await page.locator('.listings-filter-panel.is-open .filter-sheet-close').click();
    if (await page.locator('.listings-filter-panel.is-open').count()) throw new Error('map search phone filter sheet did not close');

    async function searchFor(query) {
      const input = page.locator('input[aria-label="Search listings"]');
      await input.fill(query);
      await input.press('Enter');
      await page.waitForLoadState('domcontentloaded');
      await settle(page);
    }
    async function listText() {
      const listButton = page.locator('.view-toggle button', { hasText: 'List' });
      if (await listButton.count()) await listButton.click();
      await page.waitForTimeout(400);
      return page.locator('main').innerText();
    }
    await searchFor('london ontario');
    if (!/q=london(\+|%20)ontario/i.test(page.url())) throw new Error('london ontario search did not submit');
    if (!/Synthetic Street|Fixture Avenue|Fixture Byron/.test(await listText())) {
      throw new Error('map search did not return synthetic London fixtures for london ontario');
    }
    await searchFor('London, ON');
    if (!/Synthetic Street|Fixture Avenue|Fixture Byron/.test(await listText())) {
      throw new Error('map search did not return synthetic London fixtures for London, ON');
    }
    await searchFor('Byron');
    if (!/Fixture Avenue|Fixture Byron/.test(await listText())) {
      throw new Error('map search did not return synthetic Byron fixtures');
    }
    await searchFor('zzzz-no-match');
    const empty = await page.locator('main').innerText();
    if (!/No active listings matched/.test(empty)) throw new Error('map search empty state is missing');
    await page.locator('a', { hasText: 'Reset all' }).first().click();
    await page.waitForLoadState('domcontentloaded');
    await settle(page);
    if (!/Synthetic Street|Fixture Avenue|Fixture Byron/.test(await listText())) {
      throw new Error('map search reset did not restore synthetic fixtures');
    }
    if (errors.length) throw new Error('map search phone console error: ' + errors[0]);
  }, 844);

  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/london/byron/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      await page.waitForSelector('[data-board-map="true"] [data-map-ready="true"]', { timeout: 20000 });
      const byron = await page.evaluate(() => {
        const hero = document.querySelector('[data-poi-hero="true"] img');
        const form = document.querySelector('#area-alert');
        return {
          src: hero ? hero.getAttribute('src') || '' : '',
          alt: hero ? hero.getAttribute('alt') || '' : '',
          map: Boolean(document.querySelector('[data-board-map="true"]')),
          fixture: /Fixture Avenue|Fixture Byron|Synthetic Brokerage/.test(document.body.innerText || ''),
          address: /Villagewalk|302-200/.test(form ? form.innerText : ''),
          guide: Boolean(document.querySelector('[data-area-about="true"], .editorial-guide, .area-about')),
        };
      });
      if (!/poi-byron-springbank/.test(byron.src)) throw new Error('Byron hero is not the Springbank POI photo');
      if (/house|Brucefield|Driftwood|Pinetree|HULS/i.test(byron.alt)) throw new Error('Byron hero alt text is not a point of interest');
      if (!byron.map) throw new Error('Byron board map is missing');
      if (!byron.fixture) throw new Error('Byron board is not showing synthetic fixtures');
      if (byron.address) throw new Error('Byron lead form includes the London office address');
      if (!byron.guide) throw new Error('Byron neighbourhood guide is missing');
      if (errors.length) throw new Error('Byron console error: ' + errors[0]);
    }, viewport.height);
  }
}

async function assertWave10(browser) {
  const routes = [
    ['/', 'home'],
    ['/sellers/', 'sellers'],
    ['/buyers/', 'buyers'],
    ['/communities/', 'communities'],
    ['/about/', 'about'],
  ];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 900, height: 900 }, { width: 390, height: 844 }]) {
    for (const [route, slug] of routes) {
      await withPage(browser, viewport.width, async (page, errors) => {
        const response = await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        if (!response || response.status() >= 400) throw new Error(route + ' returned ' + (response && response.status()));
        await settle(page);
        const state = await page.evaluate((name) => {
          const h1 = document.querySelector('h1');
          const h1Box = h1 ? h1.getBoundingClientRect() : null;
          const form = document.querySelector('form, .valuation-form, #seller-value, .buyers-hero-band');
          const markets = [...document.querySelectorAll('.major-markets .market-card strong')].map(node => (node.textContent || '').trim());
          const assets = [...document.querySelectorAll('.asset-class-explore .market-copy strong')].map(node => (node.textContent || '').trim());
          const marketImages = [...document.querySelectorAll('.major-markets img')].map(node => node.getAttribute('src') || '');
          const cta = [...document.querySelectorAll('a.button, button, .hc-search button, .hc-search input')].find(node => {
            const rect = node.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0;
          });
          return {
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            h1: Boolean(h1Box && h1Box.top < window.innerHeight && h1Box.height > 0),
            cta: Boolean(cta),
            address: /Villagewalk|302-200/.test(form ? form.innerText || '' : ''),
            search: Boolean(document.querySelector('.hc-search input, input[aria-label="Search listings"], input[name="q"]')),
            markets,
            assets,
            marketImages,
            outcome: /protect equity|buyer|seller|client/i.test(document.body.innerText || ''),
            name,
          };
        }, slug);
        if (state.overflow) throw new Error(slug + ' has horizontal overflow at ' + viewport.width + 'px');
        if (!state.h1) throw new Error(slug + ' is missing a heading above the fold at ' + viewport.width + 'px');
        if (!state.cta) throw new Error(slug + ' is missing a visible CTA at ' + viewport.width + 'px');
        if (state.address) throw new Error(slug + ' puts the London office address in a lead form');
        if ((slug === 'home' || slug === 'buyers') && !state.search) throw new Error(slug + ' is missing the search entry');
        if (slug === 'communities') {
          for (const market of ['London & Middlesex', 'Elgin County', 'Oxford County', 'Perth County', 'Sarnia', 'South Huron', 'Lambton Shores']) {
            if (!state.markets.includes(market)) throw new Error('communities hub is missing ' + market);
          }
          if (state.markets.some(name => /Waterfront|Luxury|Estates/.test(name))) throw new Error('communities hub treats an asset class as a geographic market');
          if (!state.assets.includes('Waterfront') || !state.assets.includes('Luxury & Estates')) throw new Error('communities hub is missing the asset class section');
          if (state.marketImages.some(src => /sellers-hero|asset-luxury|asset-residential|Brucefield|Driftwood|Pinetree|HULS/i.test(src))) {
            throw new Error('communities hub uses a house photo on a market card');
          }
          const fold = await page.evaluate(() => {
            const name = document.querySelector('.major-markets .market-copy strong');
            const note = document.querySelector('.major-markets .market-copy span');
            const bar = document.querySelector('.context-bar');
            const nameBox = name ? name.getBoundingClientRect() : null;
            const noteBox = note ? note.getBoundingClientRect() : null;
            const barVisible = bar && getComputedStyle(bar).display !== 'none';
            const barBox = barVisible ? bar.getBoundingClientRect() : null;
            return {
              nameVisible: Boolean(nameBox && nameBox.height > 0 && nameBox.top < window.innerHeight && nameBox.bottom <= window.innerHeight),
              noteClear: !barBox || !noteBox || noteBox.bottom <= barBox.top - 2,
            };
          });
          if (!fold.nameVisible) throw new Error('communities first market name is below the fold at ' + viewport.width + 'px');
          if (viewport.width === 390 && !fold.noteClear) throw new Error('communities first market note sits under the phone action bar');
        }
        if (slug === 'about' && !/Partner Referral Network|partner/i.test(await page.locator('main').innerText())) {
          throw new Error('about page is missing the partner referral capability');
        }
        if (slug === 'sellers') {
          const contrast = await page.evaluate(() => {
            const heading = document.querySelector('#seller-media-heading');
            const step = document.querySelector('.seller-process-grid h3');
            const rgb = node => node ? getComputedStyle(node).color : '';
            return {
              heading: heading ? heading.textContent || '' : '',
              headingColor: rgb(heading),
              step: step ? step.textContent || '' : '',
              stepColor: rgb(step),
            };
          });
          if (!/A launch built to be seen/.test(contrast.heading)) throw new Error('sellers media heading is missing');
          if (contrast.headingColor === 'rgb(16, 23, 63)') throw new Error('sellers media heading is not visible on the navy launch panel');
          if (!contrast.step) throw new Error('sellers process step title is missing');
          if (contrast.stepColor === 'rgb(255, 255, 255)') throw new Error('sellers process step title is white on a light card');
        }
        if (errors.length) throw new Error(slug + ' at ' + viewport.width + 'px console error: ' + errors[0]);
      }, viewport.height);
    }
  }
}

async function assertWave11(browser) {
  const routes = [
    ['/waterfront/', 'waterfront'],
    ['/luxury/', 'luxury'],
    ['/estates/', 'estates'],
    ['/farms/', 'farms'],
    ['/commercial/', 'commercial'],
    ['/new-development/', 'newdev'],
    ['/recreational/', 'recreational'],
    ['/investing/', 'investing'],
    ['/our-team/justin-konikow/', 'agent'],
    ['/blog/', 'blog'],
    ['/blog/tips-for-first-time-homebuyers/', 'article'],
    ['/404-check/', 'notfound'],
  ];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 900, height: 900 }, { width: 390, height: 844 }]) {
    for (const [route, slug] of routes) {
      await withPage(browser, viewport.width, async (page, errors) => {
        const response = await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        if (slug === 'notfound') {
          if (!response || response.status() !== 404) throw new Error('404 check did not return 404');
        } else if (!response || response.status() >= 400) {
          throw new Error(route + ' returned ' + (response && response.status()));
        }
        await settle(page);
        const state = await page.evaluate((name) => {
          const h1 = document.querySelector('h1');
          const h1Box = h1 ? h1.getBoundingClientRect() : null;
          const form = document.querySelector('form, .inquiry-form, #area-alert, #agent-contact, #vip-access');
          const cta = [...document.querySelectorAll('a.button, button, .hc-search button, .hc-search input, .asset-hub-search button')].find(node => {
            const rect = node.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0;
          });
          const hero = document.querySelector('.hc-hero-photo, .wave4-hero-photo, .agent-portrait');
          return {
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            h1: Boolean(h1Box && h1Box.top < window.innerHeight && h1Box.height > 0),
            cta: Boolean(cta),
            address: /Villagewalk|302-200/.test(form ? form.innerText || '' : ''),
            search: Boolean(document.querySelector('.asset-hub-search input, .hc-search input')),
            map: Boolean(document.querySelector('[data-board-map="true"], a[href*="view=map"]')),
            hero: hero ? hero.getAttribute('src') || '' : '',
            text: document.body.innerText || '',
            name,
          };
        }, slug);
        if (state.overflow) throw new Error(slug + ' has horizontal overflow at ' + viewport.width + 'px');
        if (!state.h1) throw new Error(slug + ' is missing a heading above the fold at ' + viewport.width + 'px');
        if (!state.cta) throw new Error(slug + ' is missing a visible CTA at ' + viewport.width + 'px');
        if (state.address) throw new Error(slug + ' puts the London office address in a lead form');
        if (['waterfront', 'luxury', 'estates', 'farms', 'commercial', 'newdev', 'recreational', 'investing'].includes(slug)) {
          if (!state.search) throw new Error(slug + ' is missing the asset class search entry');
          if (!state.map) throw new Error(slug + ' is missing the map search preview');
          if (/Brucefield|Driftwood|Pinetree|HULS/i.test(state.hero)) throw new Error(slug + ' uses a banned photo');
          if (slug === 'luxury' || slug === 'estates' || slug === 'waterfront') {
            if (/asset-luxury|asset-residential|sellers-hero/i.test(state.hero)) throw new Error(slug + ' hero uses a house photo');
            if (!/asset class|property class/i.test(state.text)) throw new Error(slug + ' is not framed as an asset class');
          }
        }
        if (slug === 'agent') {
          if (!/Book a consultation/.test(state.text)) throw new Error('agent profile is missing the consultation card');
          if (!/Areas served|London/.test(state.text)) throw new Error('agent profile is missing areas served');
          if (viewport.width === 390) {
            const bar = await page.locator('.page-mobile-actions, .context-bar').first().textContent().catch(() => '');
            if (!/Consult|Book a consultation|Call/i.test(bar || '')) throw new Error('agent profile phone action bar is missing');
          }
        }
        if (slug === 'blog' && !(await page.locator('.blog-chips button').count())) throw new Error('blog hub is missing topic filter pills');
        if (slug === 'article' && !(await page.locator('.blog-measure').count())) throw new Error('blog article is missing the reading measure');
        if (slug === 'notfound') {
          for (const label of ['Map Search', 'Sellers', 'Communities', 'Contact']) {
            if (!state.text.includes(label)) throw new Error('404 page is missing ' + label);
          }
          if (!state.search) throw new Error('404 page is missing the home search bar');
        }
        const unexpected = errors.filter(message => !(slug === 'notfound' && /404/.test(message)));
        if (unexpected.length) throw new Error(slug + ' at ' + viewport.width + 'px console error: ' + unexpected[0]);
      }, viewport.height);
    }
  }
  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const visibleCredit = async () => page.evaluate(() => {
      const credits = [...document.querySelectorAll('.hero-photo-credit')];
      const shown = credits.find(node => {
        const style = getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        return style.opacity !== '0' && rect.height > 4;
      });
      return shown ? (shown.textContent || '') : '';
    });
    await page.locator('label.hero-dot-0').click();
    const homeCredit = await visibleCredit();
    if (/Ontario Street|Stratford|Wikimedia/i.test(homeCredit)) {
      throw new Error('homepage photo credit does not match the active slide');
    }
    await page.locator('label.hero-dot-3').click();
    const stratfordCredit = await visibleCredit();
    if (!/Ontario Street/.test(stratfordCredit)) {
      throw new Error('homepage photo credit does not match the active slide');
    }
    await page.locator('label.hero-dot-0').click();
    const again = await visibleCredit();
    if (/Ontario Street|Stratford|Wikimedia/i.test(again)) {
      throw new Error('homepage photo credit does not match the active slide');
    }
    if (errors.length) throw new Error('homepage credit console error: ' + errors[0]);
  }, 900);
}

async function assertWave12(browser) {
  const routes = ['/blog/', '/waterfront/', '/our-team/justin-konikow/'];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    for (const route of routes) {
      await withPage(browser, viewport.width, async (page, errors) => {
        const response = await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        if (!response || response.status() >= 400) throw new Error(route + ' returned ' + (response && response.status()));
        await settle(page);
        const geometry = await page.evaluate(() => {
          const box = node => {
            if (!node) return null;
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return null;
            const rect = node.getBoundingClientRect();
            if (rect.width < 1 || rect.height < 1) return null;
            return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height };
          };
          const banner = box(document.querySelector('.consent-banner'));
          const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar', '.page-mobile-actions']
            .map(sel => ({ sel, box: box(document.querySelector(sel)) }))
            .filter(item => item.box);
          const shell = document.querySelector('.prime-app-shell');
          const shellBottom = shell ? shell.getBoundingClientRect().bottom : window.innerHeight;
          const headlines = [...document.querySelectorAll('h1, h2, h3, .blog-featured h2, .blog-card h2, .blog-featured h2 a, .blog-featured p, .blog-featured a.button, .agent-areas-label, .listing-card-price, .platform-points p')]
            .map(node => ({ text: (node.textContent || '').trim().slice(0, 80), box: box(node) }))
            .filter(item => item.box && item.box.bottom > 0 && item.box.top < shellBottom - 1);
          return { banner, bars, headlines, shellBottom, width: window.innerWidth, height: window.innerHeight };
        });
        const label = route + ' at ' + viewport.width + 'x' + viewport.height;
        if (!geometry.banner) throw new Error(label + ' cookie banner missing');
        if (geometry.banner.width < geometry.width - 2) throw new Error(label + ' cookie banner is not a full-width slim bar');
        if (geometry.height - geometry.banner.bottom > 2) throw new Error(label + ' cookie banner is not docked at the bottom');
        if (geometry.banner.height > 88) throw new Error(label + ' cookie banner is taller than a slim bar');
        if (viewport.width <= 768) {
          for (const bar of geometry.bars) {
            if (boxesIntersect(geometry.banner, bar.box)) throw new Error(label + ' cookie banner overlaps ' + bar.sel);
          }
        }
        for (const headline of geometry.headlines) {
          if (boxesIntersect(geometry.banner, headline.box)) {
            throw new Error(label + ' cookie banner overlaps headline: ' + headline.text);
          }
          if (headline.box.bottom > geometry.shellBottom + 1) {
            throw new Error(label + ' first-screen text is clipped above the cookie bar: ' + headline.text);
          }
        }
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }
  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.locator('button.menu-toggle').click();
    if (!(await page.locator('.nav-links.open').count())) throw new Error('mobile menu did not open');
    const locked = await page.evaluate(() => {
      const shell = document.querySelector('.prime-app-shell');
      return {
        body: getComputedStyle(document.body).overflow === 'hidden' || document.body.style.overflow === 'hidden',
        shell: shell ? getComputedStyle(shell).overflowY === 'hidden' || shell.style.overflow === 'hidden' : false,
        top: shell ? shell.scrollTop : window.scrollY,
      };
    });
    if (!locked.body || !locked.shell) throw new Error('mobile menu did not lock page scroll');
    await page.mouse.wheel(0, 900);
    const after = await page.evaluate(() => {
      const shell = document.querySelector('.prime-app-shell');
      return shell ? shell.scrollTop : window.scrollY;
    });
    if (after !== locked.top) throw new Error('mobile menu allowed the page to scroll');
    const focused = await page.evaluate(() => (document.activeElement && (document.activeElement.textContent || document.activeElement.getAttribute('aria-label') || '')).trim());
    if (!/Search Homes|Close|Menu/.test(focused)) throw new Error('mobile menu did not move focus into the open drawer');
    await page.keyboard.press('Escape');
    if (await page.locator('.nav-links.open').count()) throw new Error('Escape did not close the mobile menu');
    if (errors.length) throw new Error('mobile menu scroll lock console error: ' + errors[0]);
  });
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const price = await page.evaluate(() => {
        const node = document.querySelector('.listing-card-price');
        const shell = document.querySelector('.prime-app-shell');
        if (!node || !shell) return null;
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, shellBottom: shell.getBoundingClientRect().bottom, text: (node.textContent || '').trim() };
      });
      if (!price) throw new Error('listings price missing at ' + viewport.width + 'x' + viewport.height);
      if (price.top < price.shellBottom && price.bottom > price.shellBottom + 1) {
        throw new Error('listings price is clipped above the cookie bar at ' + viewport.width + 'x' + viewport.height + ': ' + price.text);
      }
      if (errors.length) throw new Error('listings cookie clip console error: ' + errors[0]);
    }, viewport.height);
  }
  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.locator('button.listing-all-photos').click();
    const box = await page.evaluate(() => {
      const inside = sel => {
        const node = document.querySelector(sel);
        if (!node) return null;
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
      };
      return {
        close: inside('.listing-lightbox-close'),
        prev: inside('.listing-lightbox-nav[aria-label="Previous photo"]'),
        next: inside('.listing-lightbox-nav[aria-label="Next photo"]'),
        width: window.innerWidth,
        height: window.innerHeight,
      };
    });
    for (const [name, rect] of [['close', box.close], ['previous', box.prev], ['next', box.next]]) {
      if (!rect) throw new Error('listing lightbox ' + name + ' control missing');
      if (rect.top < 0 || rect.left < 0 || rect.bottom > box.height || rect.right > box.width) {
        throw new Error('listing lightbox ' + name + ' control is outside the viewport');
      }
    }
    await page.locator('.listing-lightbox-nav[aria-label="Next photo"]').click();
    await page.locator('.listing-lightbox-close').click();
    if (await page.locator('.listing-lightbox').count()) throw new Error('listing lightbox did not close');
    if (errors.length) throw new Error('listing lightbox console error: ' + errors[0]);
  }, 900);
  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/waterfront/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const chips = await page.evaluate(() => {
      const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
      return [...document.querySelectorAll('.asset-preset-bar a')].map(node => {
        const rect = node.getBoundingClientRect();
        return { text: (node.textContent || '').trim(), top: rect.top, bottom: rect.bottom, shellBottom };
      }).filter(item => item.top < item.shellBottom && item.bottom > 0);
    });
    for (const chip of chips) {
      if (chip.bottom > chip.shellBottom + 1) throw new Error('waterfront preset chip is clipped above the cookie bar: ' + chip.text);
    }
    if (errors.length) throw new Error('waterfront preset console error: ' + errors[0]);
  }, 900);
  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.locator('button.listings-filters-toggle').click();
    const backdrop = await page.evaluate(() => {
      const node = document.querySelector('.listings-filters-backdrop');
      if (!node) return { display: 'missing', height: 0 };
      const rect = node.getBoundingClientRect();
      return { display: getComputedStyle(node).display, height: rect.height };
    });
    if (backdrop.display !== 'none' && backdrop.display !== 'missing' && backdrop.height > 1) {
      throw new Error('desktop filter backdrop is visible as a bar');
    }
    if (errors.length) throw new Error('desktop filter backdrop console error: ' + errors[0]);
  }, 900);
  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.locator('button.listings-filters-toggle').click();
    if (!(await page.locator('.listings-filter-panel.is-open').count())) throw new Error('phone filter drawer did not open');
    const backdrop = await page.evaluate(() => {
      const node = document.querySelector('.listings-filters-backdrop');
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      return { display: getComputedStyle(node).display, width: rect.width, height: rect.height };
    });
    if (!backdrop || backdrop.display === 'none' || backdrop.width < 380 || backdrop.height < 800) {
      throw new Error('phone filter backdrop is not a full-screen overlay');
    }
    await page.keyboard.press('Escape');
    if (await page.locator('.listings-filter-panel.is-open').count()) throw new Error('Escape did not close the phone filter drawer');
    if (errors.length) throw new Error('phone filter drawer console error: ' + errors[0]);
  }, 844);
  for (const viewport of [{ width: 390, height: 844 }, { width: 900, height: 1024 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const price = await page.evaluate(() => {
        const node = document.querySelector('.listing-detail .sold-price');
        const shell = document.querySelector('.prime-app-shell');
        if (!node || !shell) return null;
        const rect = node.getBoundingClientRect();
        return { text: (node.textContent || '').trim(), top: rect.top, bottom: rect.bottom, shellBottom: shell.getBoundingClientRect().bottom };
      });
      if (!price) throw new Error('listing price missing at ' + viewport.width + 'x' + viewport.height);
      if (price.bottom > price.shellBottom + 1) {
        throw new Error('listing price is clipped above the reserved action bars at ' + viewport.width + 'x' + viewport.height + ': ' + price.text);
      }
      if (errors.length) throw new Error('listing price clip console error: ' + errors[0]);
    }, viewport.height);
  }
  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const submit = await page.evaluate(() => {
      const node = [...document.querySelectorAll('button')].find(item => /Request showing/.test(item.textContent || ''));
      const shell = document.querySelector('.prime-app-shell');
      if (!node || !shell) return null;
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, shellBottom: shell.getBoundingClientRect().bottom };
    });
    if (!submit) throw new Error('listing showing button missing');
    if (submit.bottom > submit.shellBottom + 1) throw new Error('listing showing button is clipped above the cookie bar');
    if (errors.length) throw new Error('listing showing button console error: ' + errors[0]);
  }, 900);
}

function parseRgb(value) {
  const match = String(value || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?/);
  if (!match) return null;
  if (match[4] != null && Number(match[4]) === 0) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function contrastRatio(fg, bg) {
  const lum = rgb => {
    const channels = rgb.map(value => {
      const channel = value / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const lighter = Math.max(lum(fg), lum(bg));
  const darker = Math.min(lum(fg), lum(bg));
  return (lighter + 0.05) / (darker + 0.05);
}

async function assertWave14(browser) {
  const viewports = [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ];
  const chromeRoutes = ['/', '/listings/', '/buyers/', '/home-valuation/', '/our-team/', '/our-team/justin-konikow/', '/blog/', '/contact-us/', '/account/', '/london/', '/komoka/', '/listings/SYNTHLONDON1/'];
  for (const viewport of viewports) {
    for (const route of chromeRoutes) {
      await withPage(browser, viewport.width, async (page, errors) => {
        const response = await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        if (!response || response.status() >= 400) throw new Error(route + ' returned ' + (response && response.status()));
        await settle(page);
        const label = route + ' at ' + viewport.width + 'x' + viewport.height;
        const geometry = await page.evaluate(() => {
          const visible = node => {
            if (!node) return null;
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return null;
            const rect = node.getBoundingClientRect();
            if (rect.width < 1 || rect.height < 1) return null;
            return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height, text: (node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) };
          };
          const shell = document.querySelector('.prime-app-shell');
          const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
            .map(sel => ({ sel, box: visible(document.querySelector(sel)) }))
            .filter(item => item.box);
          return {
            bars,
            shellBottom: shell ? shell.getBoundingClientRect().bottom : window.innerHeight,
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            width: window.innerWidth,
          };
        });
        if (geometry.overflow) throw new Error(label + ' has horizontal overflow');
        if (viewport.width <= 768 && geometry.bars.length > 1) {
          throw new Error(label + ' shows more than one bottom bar: ' + geometry.bars.map(item => item.sel).join(', '));
        }
        if (route === '/listings/SYNTHLONDON1/' && viewport.width <= 768) {
          const listingBar = geometry.bars.find(item => item.sel === '.listing-mobile-bar');
          if (!listingBar || !/Book Tour/.test(listingBar.box.text)) throw new Error(label + ' listing action bar is missing');
        }
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const card = await page.evaluate(() => {
        const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
        const root = document.querySelector('[data-listing-card="true"]');
        const pick = sel => {
          const node = root && root.querySelector(sel);
          if (!node) return null;
          const rect = node.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, text: (node.textContent || '').trim() };
        };
        const broker = root && root.querySelector('.listing-card-broker');
        const style = broker ? getComputedStyle(broker) : null;
        return {
          shellBottom,
          price: pick('.listing-card-price'),
          specs: pick('.listing-card-specs'),
          address: pick('.listing-card-address'),
          color: style ? style.color : '',
          background: style ? getComputedStyle(broker.parentElement || broker).backgroundColor : '',
        };
      });
      const city = await page.evaluate(() => {
        const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
        const root = document.querySelector('[data-listing-card="true"]');
        const pick = sel => {
          const node = root && root.querySelector(sel);
          if (!node) return null;
          const rect = node.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, text: (node.textContent || '').trim() };
        };
        return { shellBottom, city: pick('.listing-card-city'), broker: pick('.listing-card-broker') };
      });
      const label = 'listings card at ' + viewport.width + 'x' + viewport.height;
      for (const part of ['price', 'specs', 'address']) {
        if (!card[part]) throw new Error(label + ' is missing ' + part);
        if (card[part].bottom > card.shellBottom + 1) throw new Error(label + ' ' + part + ' is clipped above the bottom chrome: ' + card[part].text);
      }
      for (const part of ['city', 'broker']) {
        if (!city[part]) throw new Error(label + ' is missing ' + part);
        if (city[part].bottom > city.shellBottom + 1) throw new Error(label + ' ' + part + ' is clipped above the bottom chrome: ' + city[part].text);
      }
      const fg = parseRgb(card.color);
      const bg = parseRgb(card.background) || [255, 255, 255];
      if (!fg || contrastRatio(fg, bg) < 4.5) throw new Error(label + ' brokerage line contrast is below 4.5');
      if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
    }, viewport.height);

    for (const route of ['/', '/buyers/']) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const map = await page.evaluate(() => {
          const link = [...document.querySelectorAll('.map-search-links a, a')].find(node => {
            if ((node.textContent || '').trim() !== 'Map Search') return false;
            const style = getComputedStyle(node);
            const rect = node.getBoundingClientRect();
            return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 1 && rect.height > 1;
          });
          const shell = document.querySelector('.prime-app-shell');
          if (!link || !shell) return null;
          const rect = link.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, shellBottom: shell.getBoundingClientRect().bottom };
        });
        const label = route + ' Map Search at ' + viewport.width + 'x' + viewport.height;
        if (!map) throw new Error(label + ' is missing');
        if (map.top < 0 || map.bottom > map.shellBottom + 1) throw new Error(label + ' is clipped above the bottom chrome');
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/home-valuation/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const type = await page.evaluate(() => {
        const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
        const buttons = [...document.querySelectorAll('.valuation-type-pills button, .valuation-pill-row button')];
        const nodes = buttons.length ? buttons : [...document.querySelectorAll('select[name="propertyType"], select')];
        return nodes.map(node => {
          const rect = node.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, shellBottom, text: (node.textContent || node.getAttribute('aria-label') || '').trim() };
        });
      });
      const label = 'valuation type at ' + viewport.width + 'x' + viewport.height;
      if (!type.length) throw new Error(label + ' control is missing');
      for (const item of type) {
        if (item.bottom > item.shellBottom + 1) throw new Error(label + ' is clipped above the bottom chrome: ' + item.text);
      }
      if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
    }, viewport.height);
  }

  await withPage(browser, 768, async (page, errors) => {
    await page.goto(BASE + '/our-team/justin-konikow/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const profile = await page.evaluate(() => {
      const h1 = document.querySelector('.agent-profile-hero h1');
      const bio = document.querySelector('.agent-profile-hero > div > p');
      return {
        h1Width: h1 ? h1.getBoundingClientRect().width : 0,
        bioWidth: bio ? bio.getBoundingClientRect().width : 0,
        bioClamp: bio ? getComputedStyle(bio).webkitLineClamp : '',
      };
    });
    if (profile.h1Width < 280) throw new Error('agent profile heading is crushed at 768px: ' + profile.h1Width);
    if (profile.bioWidth < 280) throw new Error('agent profile bio is crushed at 768px: ' + profile.bioWidth);
    if (errors.length) throw new Error('agent profile tablet console error: ' + errors[0]);
  }, 1024);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/blog/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const buying = await page.evaluate(() => {
      const chip = [...document.querySelectorAll('.blog-chips button, .blog-chips a')].find(node => (node.textContent || '').trim() === 'Buying');
      if (!chip) return null;
      const rect = chip.getBoundingClientRect();
      return { left: rect.left, right: rect.right, width: window.innerWidth };
    });
    if (!buying) throw new Error('blog Buying chip is missing at 390px');
    if (buying.left < 0 || buying.right > buying.width + 1) throw new Error('blog Buying chip is outside the phone viewport');
    if (errors.length) throw new Error('blog chip console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const back = await page.locator('.listing-stage-back a').boundingBox();
    if (!back || back.height < 44) throw new Error('Back to listings tap target is shorter than 44px');
    await page.locator('.listing-jump-tabs a[href="#rooms"]').click();
    await page.waitForTimeout(300);
    const rooms = await page.evaluate(() => {
      const node = document.getElementById('rooms');
      const shell = document.querySelector('.prime-app-shell');
      if (!node || !shell) return null;
      const rect = node.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();
      return { top: rect.top, shellTop: shellRect.top, shellBottom: shellRect.bottom, scrollTop: shell.scrollTop };
    });
    if (!rooms || rooms.scrollTop < 40) throw new Error('listing jump tabs did not scroll the listing shell');
    if (rooms.top < rooms.shellTop - 2 || rooms.top > rooms.shellBottom) throw new Error('listing jump tabs did not bring Rooms into the shell');
    if (errors.length) throw new Error('listing jump console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 1280, async (page, errors) => {
    for (const term of ['london ontario', 'London, ON', 'Byron', 'Old North', 'Komoka']) {
      await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const input = page.locator('input[aria-label="Search listings"]');
      await input.fill(term);
      await input.press('Enter');
      await page.waitForURL(/[?&]q=/);
      await settle(page);
      const text = await page.locator('main').innerText();
      if (/No active listings matched/.test(text)) throw new Error(term + ' returned an empty synthetic search');
      if (!/Synthetic|Fixture/.test(text)) throw new Error(term + ' did not stay on synthetic fixtures');
    }
    await page.goto(BASE + '/listings/?city=London', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.getByRole('link', { name: 'Reset all' }).first().click();
    await page.waitForURL(/\/listings\/?$/);
    await page.goto(BASE + '/listings/?q=zzzz-no-match', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const empty = await page.locator('main').innerText();
    if (!/No active listings matched 'zzzz-no-match'/.test(empty)) throw new Error('empty search state missing');
    if (!/Reset all/.test(empty)) throw new Error('empty search state is missing Reset all');
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const home = page.locator('input[aria-label="Search properties"]');
    await home.fill('london ontario');
    await home.press('Enter');
    await page.waitForURL(/\/listings\/?\?q=london(\+|%20)ontario/i);
    await page.goto(BASE + '/komoka/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.locator('.submarket-search-links a.button').click();
    await page.waitForURL(/\/listings\/?\?q=Komoka/);
    await settle(page);
    const komoka = await page.locator('main').innerText();
    if (/No active listings matched/.test(komoka) || !/Synthetic Komoka/.test(komoka)) {
      throw new Error('Komoka community search did not return the synthetic Komoka listing');
    }
    if (errors.length) throw new Error('Wave 14 search console error: ' + errors[0]);
  }, 900);

  const clipChecks = [
    { width: 390, height: 844, route: '/listings/SYNTHLONDON1/', selector: '.listing-quick-specs, .listing-mls', label: 'listing MLS line' },
    { width: 390, height: 844, route: '/account/', selector: 'main.account-page input[name="name"]', label: 'account name field' },
    { width: 1440, height: 900, route: '/account/', selector: 'main.account-page input[name="name"]', label: 'account name field' },
    { width: 390, height: 844, route: '/contact-us/', selector: '.contact-inquiry p', label: 'contact intro' },
    { width: 1440, height: 900, route: '/contact-us/', selector: '.contact-inquiry input[name="phone"]', label: 'contact phone field' },
    { width: 768, height: 1024, route: '/sold/SYN-LON-0001/', selector: '.sold-gate-form input', label: 'sold gate email field' },
    { width: 390, height: 844, route: '/farms/', selector: '.platform-points h2, .asset-class h2', label: 'farms next heading' },
    { width: 390, height: 844, route: '/home-valuation/', selector: '.valuation-pill-row button:last-child', label: 'valuation farm pill' },
    { width: 1440, height: 900, route: '/home-valuation/', selector: '.valuation-main button[type="submit"]', label: 'valuation next button' },
    { width: 390, height: 844, route: '/listings/SYNTHLONDON1/', selector: '.listing-header-actions button', label: 'listing save button' },
    { width: 390, height: 844, route: '/communities/', selector: '.market-submarkets a', label: 'communities neighbourhood chip' },
    { width: 390, height: 844, route: '/account/', selector: 'main.account-page input[name="email"]', label: 'account email field' },
    { width: 1440, height: 900, route: '/account/', selector: 'main.account-page input[name="email"]', label: 'account email field' },
    { width: 768, height: 1024, route: '/sold/SYN-LON-0001/', selector: '.sold-gate-form input[type="password"], .sold-gate-form input[name="password"]', label: 'sold gate password field' },
    { width: 390, height: 844, route: '/waterfront/', selector: '.platform-points p', label: 'waterfront pricing copy' },
    { width: 768, height: 1024, route: '/', selector: '.review-controls button, button.review-pause', label: 'homepage review controls' },
    { width: 390, height: 844, route: '/contact-us/', selector: '.contact-inquiry input[name="email"]', label: 'contact email field' },
    { width: 768, height: 1024, route: '/listings/SYNTHLONDON1/', selector: '.listing-spec-strip li', label: 'listing spec tile' },
    { width: 1440, height: 900, route: '/contact-us/', selector: '.contact-inquiry select[name="intent"]', label: 'contact interest field' },
    { width: 1440, height: 900, route: '/contact-us/', selector: '.contact-inquiry input[name="city"]', label: 'contact area field' },
    { width: 390, height: 844, route: '/home-valuation/', selector: '.valuation-main button[type="submit"]', label: 'valuation next button' },
    { width: 768, height: 1024, route: '/account/', selector: 'main.account-page input[name="name"]', label: 'account name field' },
    { width: 390, height: 844, route: '/sold/SYN-LON-0001/', selector: '.sold-gate-form input[name="email"]', label: 'sold gate email field' },
    { width: 390, height: 844, route: '/farms/', selector: '.platform-points h2', label: 'farms marketing heading' },
    { width: 768, height: 1024, route: '/account/', selector: 'main.account-page input[name="password"]', label: 'account password field' },
    { width: 1440, height: 900, route: '/account/', selector: 'main.account-page input[name="password"]', label: 'account password field' },
    { width: 390, height: 844, route: '/sold/SYN-LON-0001/', selector: '.sold-gate-form input[type="password"], .sold-gate-form input[name="password"]', label: 'sold gate password field' },
    { width: 768, height: 1024, route: '/our-team/justin-konikow/', selector: '.agent-profile-hero li', label: 'agent profile bullet' },
  ];
  for (const check of clipChecks) {
    await withPage(browser, check.width, async (page, errors) => {
      await page.goto(BASE + check.route, { waitUntil: 'domcontentloaded' });
      await settle(page);
      const boxes = await page.evaluate((selector) => {
        const shell = document.querySelector('.prime-app-shell');
        if (!shell) return [];
        const shellBottom = shell.getBoundingClientRect().bottom;
        return [...document.querySelectorAll(selector)].filter(item => {
          const style = getComputedStyle(item);
          const rect = item.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 1 && rect.height > 1;
        }).map(node => {
          const rect = node.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, shellBottom, text: (node.textContent || node.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60) };
        });
      }, check.selector);
      const label = check.label + ' at ' + check.width + 'x' + check.height;
      if (!boxes.length) throw new Error(label + ' is missing');
      const onScreen = boxes.filter(box => box.top < box.shellBottom - 1);
      if (!onScreen.length) throw new Error(label + ' is clipped above the bottom chrome: ' + boxes[0].text);
      for (const box of onScreen) {
        if (box.bottom > box.shellBottom + 1) throw new Error(label + ' is clipped above the bottom chrome: ' + box.text);
      }
      if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
    }, check.height);
  }

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/grand-bend/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.waitForSelector('.map-price-pill', { timeout: 8000 });
    const pills = await page.evaluate(() => {
      const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
      return [...document.querySelectorAll('.map-price-pill')].map(node => {
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, shellBottom, text: (node.textContent || '').trim() };
      }).filter(item => item.top < item.shellBottom);
    });
    if (!pills.length) throw new Error('grand bend phone map is missing a visible price pill');
    for (const pill of pills) {
      if (pill.bottom > pill.shellBottom + 1) throw new Error('grand bend phone map price pill is clipped above the bottom chrome: ' + pill.text);
    }
    if (errors.length) throw new Error('grand bend map console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 768, async (page, errors) => {
    await page.goto(BASE + '/our-team/justin-konikow/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const portrait = await page.locator('.agent-luxury .agent-portrait, .agent-portrait').first().boundingBox();
    if (!portrait || portrait.height < 240) throw new Error('agent portrait is cropped too short at 768px: ' + (portrait && portrait.height));
    if (errors.length) throw new Error('agent portrait console error: ' + errors[0]);
  }, 1024);

  await withPage(browser, 768, async (page, errors) => {
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const overlap = await page.evaluate(() => {
      const pause = document.querySelector('button.credibility-pause');
      if (!pause) return null;
      const pauseBox = pause.getBoundingClientRect();
      const viewport = document.querySelector('.credibility-viewport');
      const clip = viewport ? viewport.getBoundingClientRect() : null;
      const logos = [...document.querySelectorAll('.credibility-logo')].map(node => {
        const logo = node.getBoundingClientRect();
        if (!clip) return logo;
        return {
          left: Math.max(logo.left, clip.left),
          right: Math.min(logo.right, clip.right),
          top: Math.max(logo.top, clip.top),
          bottom: Math.min(logo.bottom, clip.bottom),
        };
      }).filter(logo => logo.right - logo.left > 1 && logo.bottom - logo.top > 1);
      return logos.some(logo => logo.right > pauseBox.left + 1 && logo.left < pauseBox.right - 1 && logo.bottom > pauseBox.top + 1 && logo.top < pauseBox.bottom - 1);
    });
    if (overlap) throw new Error('homepage credibility Pause overlaps a logo at 768px');
    if (errors.length) throw new Error('credibility pause console error: ' + errors[0]);
  }, 1024);

  await withPage(browser, 768, async (page, errors) => {
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const cards = await page.evaluate(() => {
      const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
      return [...document.querySelectorAll('.g-review-card, .review-card, .endorsement-card')].map(node => {
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, shellBottom, text: (node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) };
      }).filter(item => item.top < item.shellBottom - 1);
    });
    for (const card of cards) {
      if (card.bottom > card.shellBottom + 1) throw new Error('homepage review card is clipped above the bottom chrome at 768px: ' + card.text);
    }
    if (errors.length) throw new Error('homepage review card console error: ' + errors[0]);
  }, 1024);

  const sliceRoutes = [
    '/listings/?view=map', '/listings/', '/london/', '/grand-bend/', '/komoka/', '/listings/SYNTHLONDON1/',
    '/sold/', '/sold/SYN-LON-0001/', '/', '/sellers/', '/home-valuation/', '/buyers/', '/waterfront/',
    '/luxury/', '/estates/', '/farms/', '/commercial/', '/communities/', '/london/byron/', '/our-team/',
    '/our-team/justin-konikow/', '/find-an-agent/', '/market-insights/', '/blog/', '/account/',
    '/contact-us/', '/new-development/', '/new-development/landings-port-stanley/',
    '/blog/tips-for-first-time-homebuyers/', '/blog/moving-to-sarnia-and-lambton-shores-family-relocation-guide/',
  ];
  for (const viewport of viewports) {
    for (const route of sliceRoutes) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        if (route.includes('view=map') || route === '/london/' || route === '/grand-bend/' || route === '/komoka/' || route === '/london/byron/') {
          await page.waitForSelector('.maplibregl-canvas, [data-map-ready="true"], [data-board-map="true"]', { timeout: 12000 }).catch(() => {});
        }
        const sliced = await page.evaluate(() => {
          const shell = document.querySelector('.prime-app-shell');
          if (!shell) return ['missing shell'];
          const shellBottom = shell.getBoundingClientRect().bottom;
          const banner = document.querySelector('.consent-banner');
          const bannerVisible = banner && getComputedStyle(banner).display !== 'none' && banner.getBoundingClientRect().height > 1;
          const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
            .map(sel => document.querySelector(sel))
            .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1);
          const barTop = bars.length ? Math.min(...bars.map(node => node.getBoundingClientRect().top)) : shellBottom;
          const limit = Math.min(shellBottom, barTop, bannerVisible ? banner.getBoundingClientRect().top : shellBottom);
          const hits = [];
          const nodes = document.querySelectorAll('h1, h2, h3, h4, p, li, small, time, button, input, select, textarea, label, .listing-card-price, .listing-card-specs, .listing-card-address, .listing-card-city, .listing-card-broker, .map-price-pill, .area-board-links a, .asset-preset-bar a, .maplibregl-ctrl-attrib, .agent-area-chips li, .market-submarkets a');
          for (const node of nodes) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
            const rect = node.getBoundingClientRect();
            if (rect.width < 2 || rect.height < 2 || rect.height > 120) continue;
            if (node.closest('.search-map-pins')) continue;
            let visibleTop = rect.top;
            let visibleBottom = rect.bottom;
            let ancestor = node.parentElement;
            while (ancestor && ancestor !== document.body) {
              const ancestorStyle = getComputedStyle(ancestor);
              if (/(auto|scroll|hidden|clip)/.test(ancestorStyle.overflowY) || /(auto|scroll|hidden|clip)/.test(ancestorStyle.overflow)) {
                const ancestorRect = ancestor.getBoundingClientRect();
                visibleTop = Math.max(visibleTop, ancestorRect.top);
                visibleBottom = Math.min(visibleBottom, ancestorRect.bottom);
              }
              ancestor = ancestor.parentElement;
            }
            if (visibleBottom - visibleTop < 2) continue;
            if (visibleTop > 48 && visibleTop < limit - 1 && visibleBottom > limit) {
              hits.push((node.tagName + ' ' + (node.textContent || node.getAttribute('name') || '')).replace(/\s+/g, ' ').trim().slice(0, 60));
            }
          }
          return hits.slice(0, 4);
        });
        const label = route + ' at ' + viewport.width + 'x' + viewport.height;
        if (sliced.length) throw new Error(label + ' first-screen control is sliced by docked chrome: ' + sliced.join(' | '));
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const short = await page.evaluate(() => {
        const selectors = [
          '.site-chrome .prime-nav > a:first-child',
          '.active-filter-pills a',
          '.active-filter-pills button',
        ];
        const hits = [];
        for (const selector of selectors) {
          for (const node of document.querySelectorAll(selector)) {
            const style = getComputedStyle(node);
            const rect = node.getBoundingClientRect();
            if (style.display === 'none' || style.visibility === 'hidden' || rect.width < 1 || rect.height < 1) continue;
            if (rect.height < 44) hits.push(selector + ' ' + Math.round(rect.height));
          }
        }
        return hits;
      });
      if (short.length) throw new Error('listings tap target under 44px at ' + viewport.width + ': ' + short[0]);
      if (errors.length) throw new Error('listings tap target console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/farms/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const short = await page.evaluate(() => [...document.querySelectorAll('.asset-preset-bar a')].map(node => {
        const rect = node.getBoundingClientRect();
        return { height: rect.height, text: (node.textContent || '').trim() };
      }).filter(item => item.height > 0 && item.height < 44));
      if (short.length) throw new Error('asset preset tap target under 44px at ' + viewport.width + ': ' + short[0].text);
      if (errors.length) throw new Error('asset preset console error: ' + errors[0]);
    }, viewport.height);
  }

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/sold/SYN-LON-0001/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const gate = await page.evaluate(() => {
      const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
      const pick = sel => {
        const node = document.querySelector(sel);
        if (!node) return null;
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, shellBottom };
      };
      return {
        email: pick('.sold-gate-form input[name="email"], .sold-gate-form input[type="email"]'),
        password: pick('.sold-gate-form input[name="password"], .sold-gate-form input[type="password"]'),
        signin: pick('.sold-gate-form button'),
        cta: [...document.querySelectorAll('.sold-detail-page .wave4-hero-actions a')].map(node => {
          const rect = node.getBoundingClientRect();
          const hero = document.querySelector('.sold-detail-page .wave4-hero').getBoundingClientRect();
          return { bottom: rect.bottom, heroBottom: hero.bottom, text: (node.textContent || '').trim() };
        }),
      };
    });
    for (const part of ['email', 'password', 'signin']) {
      if (!gate[part]) throw new Error('sold detail ' + part + ' is missing at 1440px');
      if (gate[part].bottom > gate[part].shellBottom + 1) throw new Error('sold detail ' + part + ' is clipped above the bottom chrome at 1440px');
    }
    for (const cta of gate.cta) {
      if (cta.bottom > cta.heroBottom + 1) throw new Error('sold detail hero action is clipped: ' + cta.text);
    }
    if (errors.length) throw new Error('sold detail desktop console error: ' + errors[0]);
  }, 900);

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const note = await page.evaluate(() => {
      const field = document.querySelector('.listing-lead-form textarea, textarea[name="message"]');
      const shell = document.querySelector('.prime-app-shell');
      if (!field || !shell) return null;
      const rect = field.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, shellBottom: shell.getBoundingClientRect().bottom };
    });
    if (!note) throw new Error('listing inquiry note is missing at 1440px');
    if (note.top < note.shellBottom - 1 && note.bottom > note.shellBottom + 1) {
      throw new Error('listing inquiry note is clipped above the bottom chrome at 1440px');
    }
    if (errors.length) throw new Error('listing note console error: ' + errors[0]);
  }, 900);

  for (const viewport of viewports) {
    for (const route of ['/london/', '/grand-bend/', '/listings/?view=map']) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        await page.waitForSelector('.maplibregl-canvas, .map-price-pill, [data-listing-card="true"]', { timeout: 12000 }).catch(() => {});
        const board = await page.evaluate(() => {
          const shell = document.querySelector('.prime-app-shell');
          const shellBottom = shell ? shell.getBoundingClientRect().bottom : window.innerHeight;
          const card = document.querySelector('.search-list [data-listing-card="true"], [data-listing-card="true"]');
          const broker = card && card.querySelector('.listing-card-broker');
          const attrib = document.querySelector('.maplibregl-ctrl-attrib');
          const box = node => {
            if (!node) return null;
            const style = getComputedStyle(node);
            const rect = node.getBoundingClientRect();
            if (style.display === 'none' || rect.width < 1 || rect.height < 1) return null;
            return { top: rect.top, bottom: rect.bottom, text: (node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48) };
          };
          const list = document.querySelector('.search-list');
          return { shellBottom, broker: box(broker), attrib: box(attrib), cardTop: card ? card.getBoundingClientRect().top : null, listBottom: list && getComputedStyle(list).display !== 'none' ? list.getBoundingClientRect().bottom : null };
        });
        const label = route + ' board chrome at ' + viewport.width + 'x' + viewport.height;
        if (board.broker && board.cardTop != null && board.cardTop < board.shellBottom - 8 && board.broker.top < board.shellBottom && board.broker.bottom > board.shellBottom) {
          throw new Error(label + ' listing brokerage line is clipped above the bottom chrome: ' + board.broker.text);
        }
        if (board.broker && board.cardTop != null && board.cardTop < board.shellBottom - 40 && board.broker.bottom > board.shellBottom) {
          throw new Error(label + ' listing brokerage line sits below the first screen: ' + board.broker.text);
        }
        if (board.broker && board.listBottom && board.broker.bottom > board.listBottom + 1) {
          throw new Error(label + ' listing brokerage line is clipped by the results pane: ' + board.broker.text);
        }
        if (board.attrib && board.attrib.top < board.shellBottom - 1 && board.attrib.bottom > board.shellBottom) {
          throw new Error(label + ' map attribution is clipped above the bottom chrome');
        }
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/our-team/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const short = await page.evaluate(() => [...document.querySelectorAll('.team-intro a[href^="tel:"], .team-intro a[href^="mailto:"]')].map(node => {
        const rect = node.getBoundingClientRect();
        return { height: rect.height, text: (node.textContent || '').trim() };
      }).filter(item => item.height > 0 && item.height < 44));
      if (short.length) throw new Error('team contact tap target under 44px at ' + viewport.width + ': ' + short[0].text);
      if (errors.length) throw new Error('team contact console error: ' + errors[0]);
    }, viewport.height);
  }

  for (const viewport of [{ width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const pause = await page.locator('button.credibility-pause').boundingBox();
      if (!pause || pause.height < 44) throw new Error('credibility pause tap target under 44px at ' + viewport.width + ': ' + (pause && pause.height));
      const awards = await page.locator('a.credibility-viewport').boundingBox();
      if (!awards || awards.height < 44) throw new Error('credibility awards tap target under 44px at ' + viewport.width + ': ' + (awards && awards.height));
      if (errors.length) throw new Error('credibility tap console error: ' + errors[0]);
    }, viewport.height);
  }

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const overlay = await page.locator('.listing-map-overlay').boundingBox();
    if (overlay && overlay.height < 44) throw new Error('listing full map tap target under 44px at 1440px: ' + overlay.height);
    if (errors.length) throw new Error('listing map overlay console error: ' + errors[0]);
  }, 900);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/account/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const dock = await page.evaluate(() => {
      const banner = document.querySelector('.consent-banner');
      if (!banner) return null;
      const rect = banner.getBoundingClientRect();
      return { bottom: rect.bottom, viewport: window.innerHeight, gap: window.innerHeight - rect.bottom };
    });
    if (!dock) throw new Error('account phone cookie banner is missing');
    if (dock.gap > 1) throw new Error('account phone cookie banner is not docked: ' + dock.gap + 'px gap');
    if (errors.length) throw new Error('account cookie console error: ' + errors[0]);
  }, 844);

  for (const viewport of viewports) {
    for (const route of ['/listings/?view=map', '/london/', '/grand-bend/', '/london/byron/']) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        await page.waitForSelector('.maplibregl-canvas, .map-price-pill', { timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(400);
        const board = await page.evaluate(() => {
          const shell = document.querySelector('.prime-app-shell');
          const panel = document.querySelector('.search-map');
          const attrib = document.querySelector('.search-map .maplibregl-ctrl-attrib, .maplibregl-ctrl-attrib');
          if (!shell || !panel) return null;
          const shellBottom = shell.getBoundingClientRect().bottom;
          const map = panel.getBoundingClientRect();
          const attribBox = attrib ? attrib.getBoundingClientRect() : null;
          const pills = [...document.querySelectorAll('.map-price-pill')].map(node => {
            const rect = node.getBoundingClientRect();
            return { text: (node.textContent || '').trim(), left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
          });
          return {
            shellBottom,
            mapTop: map.top,
            mapBottom: map.bottom,
            mapLeft: map.left,
            mapRight: map.right,
            attrib: attribBox ? { top: attribBox.top, bottom: attribBox.bottom, left: attribBox.left, right: attribBox.right } : null,
            pills,
          };
        });
        const label = route + ' first-screen map at ' + viewport.width + 'x' + viewport.height;
        if (!board) throw new Error(label + ' is missing');
        if (board.mapTop < board.shellBottom - 8) {
          if (board.mapBottom > board.shellBottom + 1) throw new Error(label + ' canvas runs under the docked chrome');
          if (!board.attrib) throw new Error(label + ' attribution is missing');
          if (board.attrib.bottom > board.shellBottom + 1 || board.attrib.top < board.mapTop - 1) {
            throw new Error(label + ' attribution is clipped above the bottom chrome');
          }
          for (const pill of board.pills) {
            if (pill.top >= board.shellBottom) continue;
            if (pill.left < board.mapLeft - 1 || pill.right > board.mapRight + 1 || pill.top < board.mapTop - 1 || pill.bottom > board.mapBottom + 1) {
              throw new Error(label + ' price pill is clipped by the map edge: ' + pill.text);
            }
          }
        }
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/blog/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const featured = await page.evaluate(() => {
        const img = document.querySelector('.blog-featured img');
        const shell = document.querySelector('.prime-app-shell');
        if (!img || !shell) return null;
        const rect = img.getBoundingClientRect();
        return { height: rect.height, top: rect.top, shellBottom: shell.getBoundingClientRect().bottom };
      });
      const minHeight = viewport.width >= 1440 ? 150 : 120;
      if (!featured) throw new Error('blog featured image is missing at ' + viewport.width);
      if (featured.top < featured.shellBottom && featured.height < minHeight) {
        throw new Error('blog featured image is crushed at ' + viewport.width + ': ' + featured.height);
      }
      if (errors.length) throw new Error('blog featured console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/our-team/justin-konikow/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const portrait = await page.evaluate(() => {
        const img = document.querySelector('.agent-luxury .agent-portrait, .agent-portrait');
        if (!img) return null;
        return { position: getComputedStyle(img).objectPosition, height: img.getBoundingClientRect().height };
      });
      if (!portrait) throw new Error('agent portrait is missing at ' + viewport.width);
      if (viewport.width <= 1099 && !/^((top center)|(50% 0%)|(center top))$/.test(portrait.position) && !portrait.position.startsWith('50% 0')) {
        throw new Error('agent portrait crops the face at ' + viewport.width + ': ' + portrait.position);
      }
      if (errors.length) throw new Error('agent portrait crop console error: ' + errors[0]);
    }, viewport.height);
  }

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/new-development/landings-port-stanley/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const gallery = await page.evaluate(() => {
      const img = document.querySelector('.project-gallery img');
      const shell = document.querySelector('.prime-app-shell');
      if (!img || !shell) return null;
      const rect = img.getBoundingClientRect();
      const shellBottom = shell.getBoundingClientRect().bottom;
      const visible = Math.max(0, Math.min(rect.bottom, shellBottom) - Math.max(rect.top, 0));
      return { visible, top: rect.top, shellBottom };
    });
    if (!gallery) throw new Error('new development gallery image is missing at 390px');
    if (gallery.top < gallery.shellBottom && gallery.visible < 80) {
      throw new Error('new development gallery image is only a strip at 390px: ' + gallery.visible);
    }
    if (errors.length) throw new Error('new development gallery console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 1440, async (page, errors) => {
    for (const route of ['/london/', '/grand-bend/', '/london/byron/']) {
      await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
      await settle(page);
      const links = await page.evaluate(() => {
        const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
        return [...document.querySelectorAll('.area-board-links a, .search-map-note')].map(node => {
          const rect = node.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, shellBottom, text: (node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48) };
        }).filter(item => item.top < item.shellBottom - 1);
      });
      for (const link of links) {
        if (link.bottom > link.shellBottom + 1) throw new Error(route + ' board action is clipped above the bottom chrome at 1440px: ' + link.text);
      }
    }
    if (errors.length) throw new Error('area board desktop console error: ' + errors[0]);
  }, 900);

  await withPage(browser, 768, async (page, errors) => {
    await page.goto(BASE + '/account/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const legend = await page.evaluate(() => {
      const node = [...document.querySelectorAll('legend, button')].find(item => /Required agreements|Request/.test(item.textContent || ''));
      const shell = document.querySelector('.prime-app-shell');
      if (!node || !shell) return null;
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, shellBottom: shell.getBoundingClientRect().bottom, text: (node.textContent || '').trim().slice(0, 40) };
    });
    if (legend && legend.top < legend.shellBottom - 1 && legend.bottom > legend.shellBottom + 1) {
      throw new Error('account tablet control is clipped above the bottom chrome: ' + legend.text);
    }
    if (errors.length) throw new Error('account tablet console error: ' + errors[0]);
  }, 1024);

  const heroRoutes = ['/blog/', '/account/', '/sellers/', '/new-development/landings-port-stanley/', '/komoka/', '/london/byron/'];
  for (const viewport of viewports) {
    for (const route of heroRoutes) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const clipped = await page.evaluate(() => {
          const heroes = [...document.querySelectorAll('.wave4-hero, .account-hero, .platform-hero, .submarket-poi-hero')];
          const hits = [];
          for (const hero of heroes) {
            const heroBox = hero.getBoundingClientRect();
            if (heroBox.height < 2 || heroBox.bottom < 48) continue;
            for (const node of hero.querySelectorAll('h1, p, a, button')) {
              const style = getComputedStyle(node);
              const rect = node.getBoundingClientRect();
              if (style.display === 'none' || style.visibility === 'hidden' || rect.width < 2 || rect.height < 2) continue;
              if (rect.bottom > heroBox.bottom + 1 || rect.top < heroBox.top - 1) {
                hits.push((node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48));
              }
            }
          }
          return hits.slice(0, 4);
        });
        const label = route + ' hero copy at ' + viewport.width + 'x' + viewport.height;
        if (clipped.length) throw new Error(label + ' is clipped by the hero: ' + clipped.join(' | '));
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/our-team/justin-konikow/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const portrait = await page.evaluate(() => {
        const img = document.querySelector('.agent-luxury .agent-portrait, .agent-portrait');
        if (!img) return null;
        return { fit: getComputedStyle(img).objectFit, height: img.getBoundingClientRect().height };
      });
      if (!portrait) throw new Error('agent portrait is missing at ' + viewport.width);
      if (portrait.fit !== 'contain') throw new Error('agent portrait crops the face at ' + viewport.width + ': ' + portrait.fit);
      if (viewport.width === 768 && portrait.height < 240) throw new Error('agent portrait is cropped too short at 768px: ' + portrait.height);
      if (errors.length) throw new Error('agent portrait contain console error: ' + errors[0]);
    }, viewport.height);
  }

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/sold/SYN-LON-0001/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const password = await page.evaluate(() => {
      const node = document.querySelector('.sold-gate-form input[name="password"], .sold-gate-form input[type="password"]');
      const shell = document.querySelector('.prime-app-shell');
      if (!node || !shell) return null;
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, shellBottom: shell.getBoundingClientRect().bottom };
    });
    if (!password) throw new Error('sold phone password field is missing');
    if (password.top < password.shellBottom - 1 && password.bottom > password.shellBottom + 1) {
      throw new Error('sold phone password field is clipped above the bottom chrome');
    }
    if (errors.length) throw new Error('sold phone password console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 768, async (page, errors) => {
    await page.goto(BASE + '/our-team/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const chips = await page.evaluate(() => {
      const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
      return [...document.querySelectorAll('.team-filters button')].map(node => {
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, shellBottom, text: (node.textContent || '').trim() };
      }).filter(item => item.top < item.shellBottom - 1);
    });
    for (const chip of chips) {
      if (chip.bottom > chip.shellBottom + 1) throw new Error('team filter chip is clipped above the bottom chrome at 768px: ' + chip.text);
    }
    if (errors.length) throw new Error('team filter console error: ' + errors[0]);
  }, 1024);

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/komoka/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const overlay = await page.evaluate(() => {
        const hero = document.querySelector('.submarket-poi-hero');
        const lede = document.querySelector('.submarket-lede');
        if (!hero || !lede) return null;
        const after = getComputedStyle(hero, '::after');
        const heroBox = hero.getBoundingClientRect();
        const ledeBox = lede.getBoundingClientRect();
        return {
          content: after.content,
          ledeRight: ledeBox.right,
          heroRight: heroBox.right,
          ledeBottom: ledeBox.bottom,
          heroBottom: heroBox.bottom,
        };
      });
      const label = 'komoka hero overlay at ' + viewport.width + 'x' + viewport.height;
      if (!overlay) throw new Error(label + ' is missing');
      if (!overlay.content || overlay.content === 'none') throw new Error(label + ' is missing the contrast scrim');
      if (overlay.ledeRight > overlay.heroRight - 8 || overlay.ledeBottom > overlay.heroBottom + 1) {
        throw new Error(label + ' lede leaves the hero panel');
      }
      if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
    }, viewport.height);
  }

  const clearanceChecks = [
    { width: 390, height: 844, route: '/blog/', selector: '.blog-featured h2', label: 'blog featured title' },
    { width: 768, height: 1024, route: '/blog/', selector: '.blog-featured h2, .blog-featured .button', label: 'blog featured title' },
    { width: 1440, height: 900, route: '/blog/', selector: '.blog-featured h2, .blog-featured .button', label: 'blog featured title' },
    { width: 390, height: 844, route: '/sold/SYN-LON-0001/', selector: '.sold-gate-form button', label: 'sold sign-in button' },
    { width: 768, height: 1024, route: '/sold/SYN-LON-0001/', selector: '.sold-gate-form button', label: 'sold sign-in button' },
    { width: 390, height: 844, route: '/our-team/justin-konikow/', selector: '.agent-area-chips li', label: 'agent area chip' },
    { width: 768, height: 1024, route: '/our-team/justin-konikow/', selector: '.agent-area-chips li', label: 'agent area chip' },
    { width: 1440, height: 900, route: '/our-team/justin-konikow/', selector: '.agent-area-chips li', label: 'agent area chip' },
    { width: 390, height: 844, route: '/luxury/', selector: '.platform-points p', label: 'asset hub pricing copy' },
    { width: 390, height: 844, route: '/estates/', selector: '.platform-points p', label: 'asset hub pricing copy' },
    { width: 390, height: 844, route: '/waterfront/', selector: '.platform-points p', label: 'asset hub pricing copy' },
    { width: 768, height: 1024, route: '/komoka/', selector: '.editorial-guide p', label: 'komoka lifestyle copy', scroll: true },
    { width: 1440, height: 900, route: '/sellers/', selector: '.what-you-get li', label: 'sellers benefit line' },
    { width: 1440, height: 900, route: '/account/', selector: 'main.account-page input[name="password"]', label: 'account password field' },
    { width: 390, height: 844, route: '/account/', selector: 'main.account-page input[name="email"]', label: 'account email field' },
  ];
  await withPage(browser, 390, async (page, errors) => {
    const terms = [];
    page.on('request', request => {
      if (request.url().includes('/api/account/terms/')) terms.push(request.method());
    });
    for (let i = 0; i < 24; i++) {
      await page.goto(BASE + '/account/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(250);
    }
    if (terms.length) throw new Error('account page load records terms before the visitor opens them');
    if (errors.length) throw new Error('account terms console error: ' + errors[0]);
  }, 844);
  for (const check of clearanceChecks) {
    await withPage(browser, check.width, async (page, errors) => {
      await page.goto(BASE + check.route, { waitUntil: 'domcontentloaded' });
      await settle(page);
      if (check.scroll) {
        await page.evaluate((selector) => {
          const node = document.querySelector(selector);
          const shell = document.querySelector('.prime-app-shell');
          if (!(node instanceof HTMLElement) || !(shell instanceof HTMLElement)) return;
          const top = node.getBoundingClientRect().top - shell.getBoundingClientRect().top + shell.scrollTop - 80;
          shell.scrollTo(0, Math.max(0, top));
        }, check.selector);
        await page.waitForTimeout(200);
      }
      const boxes = await page.evaluate((selector) => {
        const shell = document.querySelector('.prime-app-shell');
        if (!shell) return [];
        const shellBottom = shell.getBoundingClientRect().bottom;
        const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
          .map(sel => document.querySelector(sel))
          .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1);
        const barTop = bars.length ? Math.min(...bars.map(node => node.getBoundingClientRect().top)) : shellBottom;
        const limit = Math.min(shellBottom, barTop);
        return [...document.querySelectorAll(selector)].filter(item => {
          const style = getComputedStyle(item);
          const rect = item.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 1 && rect.height > 1 && rect.height <= 140;
        }).map(node => {
          const rect = node.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, limit, text: (node.textContent || node.getAttribute('name') || '').replace(/\s+/g, ' ').trim().slice(0, 60) };
        });
      }, check.selector);
      const label = check.label + ' at ' + check.width + 'x' + check.height;
      if (!boxes.length) throw new Error(label + ' is missing');
      const onScreen = boxes.filter(box => box.top < box.limit - 1);
      if (!onScreen.length) throw new Error(label + ' is clipped above the bottom chrome: ' + boxes[0].text);
      for (const box of onScreen) {
        if (box.bottom > box.limit + 1) throw new Error(label + ' is clipped above the bottom chrome: ' + box.text);
      }
      if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
    }, check.height);
  }

  const rawSliceRoutes = [
    '/listings/?view=map', '/listings/', '/london/', '/grand-bend/', '/komoka/', '/listings/SYNTHLONDON1/',
    '/sold/', '/sold/SYN-LON-0001/', '/', '/sellers/', '/home-valuation/', '/buyers/', '/waterfront/',
    '/luxury/', '/estates/', '/farms/', '/commercial/', '/communities/', '/london/byron/', '/our-team/',
    '/our-team/justin-konikow/', '/find-an-agent/', '/market-insights/', '/blog/', '/account/',
    '/contact-us/', '/new-development/', '/new-development/landings-port-stanley/',
    '/blog/tips-for-first-time-homebuyers/',
  ];
  for (const viewport of viewports) {
    for (const route of rawSliceRoutes) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const sliced = await page.evaluate(() => {
          const shell = document.querySelector('.prime-app-shell');
          if (!shell) return ['missing shell'];
          const shellBottom = shell.getBoundingClientRect().bottom;
          const banner = document.querySelector('.consent-banner');
          const bannerVisible = banner && getComputedStyle(banner).display !== 'none' && banner.getBoundingClientRect().height > 1;
          const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
            .map(sel => document.querySelector(sel))
            .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1);
          const barTop = bars.length ? Math.min(...bars.map(node => node.getBoundingClientRect().top)) : shellBottom;
          const limit = Math.min(shellBottom, barTop, bannerVisible ? banner.getBoundingClientRect().top : shellBottom);
          const hits = [];
          const nodes = document.querySelectorAll('h1, h2, h3, h4, p, li, small, time, button, input, select, textarea, label, .eyebrow, .sold-preview-copy, .sold-price-badge, .agent-area-chips li, .market-submarkets a, .listing-card-broker, .map-price-pill');
          for (const node of nodes) {
            if (node.closest('.consent-banner, .proto-mobile-bar, .listing-mobile-bar, .context-bar, .site-chrome, .search-map-pins')) continue;
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
            const rect = node.getBoundingClientRect();
            if (rect.width < 2 || rect.height < 2 || rect.height > 140) continue;
            if (rect.top > 48 && rect.top < limit - 1 && rect.bottom > limit + 1) {
              hits.push((node.tagName + ' ' + (node.textContent || node.getAttribute('name') || '')).replace(/\s+/g, ' ').trim().slice(0, 60));
            }
          }
          return hits.slice(0, 4);
        });
        const label = route + ' at ' + viewport.width + 'x' + viewport.height;
        if (sliced.length) throw new Error(label + ' raw first-screen line is sliced by docked chrome: ' + sliced.join(' | '));
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/communities/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const photos = await page.evaluate(() => {
        const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
        return [...document.querySelectorAll('.communities-page .market-card img')].map(img => {
          const rect = img.getBoundingClientRect();
          return { top: rect.top, height: rect.height, shellBottom };
        }).filter(item => item.top < item.shellBottom - 8);
      });
      if (!photos.length) throw new Error('community photo is missing at ' + viewport.width);
      for (const photo of photos) {
        if (photo.height < 112) throw new Error('community photo is crushed at ' + viewport.width + ': ' + photo.height);
      }
      if (errors.length) throw new Error('community photo console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/sold/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const badges = await page.evaluate(() => {
        const shell = document.querySelector('.prime-app-shell');
        const shellBottom = shell.getBoundingClientRect().bottom;
        const banner = document.querySelector('.consent-banner');
        const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
          .map(sel => document.querySelector(sel))
          .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1);
        const barTop = bars.length ? Math.min(...bars.map(node => node.getBoundingClientRect().top)) : shellBottom;
        const limit = Math.min(shellBottom, barTop, banner && getComputedStyle(banner).display !== 'none' ? banner.getBoundingClientRect().top : shellBottom);
        return [...document.querySelectorAll('.sold-price-badge, .sold-preview-card')].map(node => {
          const rect = node.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, limit, text: (node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) };
        }).filter(item => item.top < item.limit - 1);
      });
      for (const badge of badges) {
        if (badge.bottom > badge.limit + 1) throw new Error('sold preview badge is sliced at ' + viewport.width + ': ' + badge.text);
      }
      if (errors.length) throw new Error('sold preview console error: ' + errors[0]);
    }, viewport.height);
  }

  for (const viewport of [{ width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    for (const route of ['/our-team/', '/find-an-agent/']) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const portraits = await page.evaluate(() => {
          const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
          const banner = document.querySelector('.consent-banner');
          const limit = Math.min(shellBottom, banner && getComputedStyle(banner).display !== 'none' ? banner.getBoundingClientRect().top : shellBottom);
          return [...document.querySelectorAll('.agent-card img, .agent-card strong')].map(node => {
            const rect = node.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, limit, text: (node.getAttribute('alt') || node.textContent || '').trim().slice(0, 40) };
          }).filter(item => item.top < item.limit - 1);
        });
        for (const portrait of portraits) {
          if (portrait.bottom > portrait.limit + 1) throw new Error(route + ' team portrait is sliced by docked chrome at ' + viewport.width + ': ' + portrait.text);
        }
        if (errors.length) throw new Error(route + ' team portrait console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.evaluate(() => {
      const shell = document.querySelector('.prime-app-shell');
      const tabs = document.querySelector('.listing-jump-tabs');
      if (shell && tabs) shell.scrollTo(0, Math.max(0, tabs.getBoundingClientRect().top + shell.scrollTop - 80));
    });
    await page.waitForTimeout(200);
    const peek = await page.evaluate(() => {
      const nav = document.querySelector('.listing-jump-tabs');
      if (!nav) return null;
      const navBox = nav.getBoundingClientRect();
      const hidden = [...nav.querySelectorAll('a')].find(link => link.getBoundingClientRect().left >= navBox.right - 4);
      const peeking = [...nav.querySelectorAll('a')].find(link => {
        const rect = link.getBoundingClientRect();
        return rect.left < navBox.right - 12 && rect.right > navBox.right - 8;
      });
      return {
        overflow: nav.scrollWidth > nav.clientWidth + 4,
        peek: Boolean(peeking),
        hidden: hidden ? (hidden.textContent || '').trim() : '',
        mask: getComputedStyle(nav).maskImage || getComputedStyle(nav).webkitMaskImage,
      };
    });
    if (!peek) throw new Error('listing jump tabs are missing at 390px');
    if (peek.overflow && !peek.peek && !/gradient/.test(peek.mask || '')) {
      throw new Error('listing jump tabs hide the next section without a peek');
    }
    if (errors.length) throw new Error('listing jump peek console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/contact-us/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.waitForSelector('.maplibregl-canvas, .contact-office-map', { timeout: 8000 }).catch(() => {});
    const map = await page.evaluate(() => {
      const node = document.querySelector('.contact-office-map');
      const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, shellBottom };
    });
    if (!map) throw new Error('contact office map is missing at 1440px');
    if (map.top < map.shellBottom - 1 && map.bottom > map.shellBottom + 1) {
      throw new Error('contact office map is sliced by docked chrome at 1440px');
    }
    if (errors.length) throw new Error('contact map console error: ' + errors[0]);
  }, 900);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/new-development/landings-port-stanley/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const gallery = await page.evaluate(() => {
      const img = document.querySelector('.project-gallery img');
      const shellBottom = document.querySelector('.prime-app-shell').getBoundingClientRect().bottom;
      const bars = ['.proto-mobile-bar', '.listing-mobile-bar']
        .map(sel => document.querySelector(sel))
        .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1);
      const limit = Math.min(shellBottom, bars.length ? Math.min(...bars.map(node => node.getBoundingClientRect().top)) : shellBottom);
      if (!img) return null;
      const rect = img.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: rect.height, limit };
    });
    if (!gallery) throw new Error('new development gallery image is missing at 390px');
    if (gallery.top < gallery.limit - 1 && gallery.bottom > gallery.limit + 1) {
      throw new Error('new development gallery image is sliced by docked chrome at 390px');
    }
    if (gallery.top < gallery.limit - 1 && gallery.height < 96) {
      throw new Error('new development gallery image is crushed at 390px: ' + gallery.height);
    }
    if (errors.length) throw new Error('new development gallery console error: ' + errors[0]);
  }, 844);

  const foldChecks = [
    { width: 390, height: 844, route: '/communities/', selector: '.market-submarkets a', label: 'communities phone chip' },
    { width: 1440, height: 900, route: '/communities/', selector: '.market-card strong', label: 'communities desktop title' },
    { width: 390, height: 844, route: '/our-team/justin-konikow/', selector: '.agent-benefit-list li', label: 'agent phone benefit' },
    { width: 1440, height: 900, route: '/our-team/', selector: '.agent-card-profile', label: 'team desktop profile link' },
    { width: 1440, height: 900, route: '/find-an-agent/', selector: '.agent-card-profile', label: 'find agent desktop profile link' },
    { width: 1440, height: 900, route: '/buyers/', selector: '.buyer-advantage h2', label: 'buyers desktop heading' },
    { width: 1440, height: 900, route: '/market-insights/', selector: '.insights-region-grid img', label: 'insights desktop region photo' },
    { width: 768, height: 1024, route: '/listings/', selector: '.listing-card-photo-link', label: 'listings tablet photo' },
    { width: 1440, height: 900, route: '/listings/', selector: '.listing-card-photo-link', label: 'listings desktop photo' },
    { width: 1440, height: 900, route: '/listings/?view=map', selector: '.listing-card-photo-link', label: 'map desktop photo' },
    { width: 390, height: 844, route: '/sold/', selector: '.sold-preview-card img', label: 'sold phone preview photo' },
  ];
  for (const check of foldChecks) {
    for (const viewport of viewports) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + check.route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        if (check.route.includes('view=map')) {
          await page.waitForSelector('.listing-card-photo-link, .map-price-pill', { timeout: 12000 }).catch(() => {});
        }
        const boxes = await page.evaluate((selector) => {
          const shell = document.querySelector('.prime-app-shell');
          if (!shell) return [];
          const shellBottom = shell.getBoundingClientRect().bottom;
          const banner = document.querySelector('.consent-banner');
          const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
            .map(sel => document.querySelector(sel))
            .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1);
          const barTop = bars.length ? Math.min(...bars.map(node => node.getBoundingClientRect().top)) : shellBottom;
          const limit = Math.min(shellBottom, barTop, banner && getComputedStyle(banner).display !== 'none' ? banner.getBoundingClientRect().top : shellBottom);
          return [...document.querySelectorAll(selector)].map(node => {
            const rect = node.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, limit, text: (node.textContent || node.getAttribute('alt') || '').replace(/\s+/g, ' ').trim().slice(0, 48) };
          }).filter(item => item.top > 40 && item.top < item.limit - 1);
        }, check.selector);
        const label = check.label + ' at ' + viewport.width + 'x' + viewport.height;
        for (const box of boxes) {
          if (box.bottom > box.limit + 1) throw new Error(label + ' is sliced by docked chrome: ' + box.text);
        }
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/buyers/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const hero = await page.evaluate(() => {
        const img = document.querySelector('.buyers-hero');
        if (!img) return null;
        return { height: img.getBoundingClientRect().height };
      });
      if (!hero) throw new Error('buyers hero is missing at ' + viewport.width);
      if (viewport.width >= 1440 && hero.height < 140) throw new Error('buyers hero is crushed at 1440px: ' + hero.height);
      if (errors.length) throw new Error('buyers hero console error: ' + errors[0]);
    }, viewport.height);
  }

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.locator('.listing-jump-tabs a[href="#rooms"]').click();
    await page.waitForTimeout(300);
    const tabs = await page.evaluate(() => {
      const nav = document.querySelector('.listing-jump-tabs');
      const overview = document.querySelector('.listing-jump-tabs a[href="#overview"]');
      if (!nav || !overview) return null;
      const navBox = nav.getBoundingClientRect();
      const linkBox = overview.getBoundingClientRect();
      return { left: linkBox.left, right: linkBox.right, navLeft: navBox.left, navRight: navBox.right, text: (overview.textContent || '').trim() };
    });
    if (!tabs) throw new Error('listing jump tabs are missing after Rooms');
    if (tabs.left < tabs.navLeft - 1 || tabs.right > tabs.navRight + 1) {
      throw new Error('listing jump tabs clip Overview after Rooms: ' + tabs.text);
    }
    if (errors.length) throw new Error('listing jump overview console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 1280, async (page, errors) => {
    await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const cityPill = page.locator('.active-filter-pills a', { hasText: 'City: London' }).first();
    if (!(await cityPill.count())) throw new Error('default listings search is missing the London city filter');
    await cityPill.click();
    await page.waitForURL(/city=All(\+|%20)Ontario/);
    await settle(page);
    const cleared = await page.locator('main').innerText();
    if (/City: London/.test(cleared)) throw new Error('clearing the London city filter left City: London in place');
    if (!/Synthetic|Fixture/.test(cleared)) throw new Error('clearing the London city filter left the synthetic fixtures');
    if (errors.length) throw new Error('city filter clear console error: ' + errors[0]);
  }, 900);

  const glyphRoutes = [
    '/listings/?view=map', '/listings/', '/london/', '/grand-bend/', '/komoka/', '/listings/SYNTHLONDON1/',
    '/sold/', '/sold/SYN-LON-0001/', '/', '/sellers/', '/home-valuation/', '/buyers/', '/waterfront/',
    '/luxury/', '/estates/', '/farms/', '/commercial/', '/communities/', '/london/byron/', '/our-team/',
    '/our-team/justin-konikow/', '/find-an-agent/', '/market-insights/', '/blog/', '/account/',
    '/contact-us/', '/new-development/', '/new-development/landings-port-stanley/',
    '/blog/tips-for-first-time-homebuyers/',
    '/listings/?q=london%20ontario', '/listings/?q=London%2C%20ON', '/listings/?q=Komoka',
    '/listings/?q=zzzz-no-match', '/listings/?view=map&q=zzzz-no-match',
    '/prime-privacy-policy/',
  ];
  for (const viewport of viewports) {
    for (const route of glyphRoutes) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        if (/map|london|grand-bend|komoka|byron|waterfront|luxury|estates|farms|commercial/.test(route)) {
          await page.waitForSelector('.maplibregl-canvas, .map-price-pill, [data-listing-card="true"]', { timeout: 12000 }).catch(() => {});
        }
        const sliced = await page.evaluate(() => {
          const shell = document.querySelector('.prime-app-shell');
          if (!shell) return ['missing shell'];
          const shellBottom = shell.getBoundingClientRect().bottom;
          const chrome = ['.consent-banner', '.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
            .map(sel => document.querySelector(sel))
            .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1)
            .map(node => node.getBoundingClientRect().top);
          const limit = Math.min(shellBottom, ...(chrome.length ? chrome : [shellBottom]));
          const hits = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            const text = (node.textContent || '').replace(/\s+/g, ' ').trim();
            if (!text) continue;
            const el = node.parentElement;
            if (!el || el.closest('.consent-banner, .proto-mobile-bar, .listing-mobile-bar, .context-bar, .site-chrome, .search-map-pins, script, style, noscript')) continue;
            const box = el.getBoundingClientRect();
            if (box.width < 2 || box.height < 2) continue;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const rect of range.getClientRects()) {
              if (rect.width < 2 || rect.height < 2) continue;
              if (rect.top > 40 && rect.top < limit - 1 && rect.bottom > limit + 0.5) {
                hits.push(text.slice(0, 48));
              }
            }
          }
          return hits.slice(0, 4);
        });
        const label = route + ' at ' + viewport.width + 'x' + viewport.height;
        if (sliced.length) throw new Error(label + ' glyph is sliced by docked chrome: ' + sliced.join(' | '));
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    for (const route of ['/listings/?view=map', '/london/', '/grand-bend/', '/komoka/', '/london/byron/']) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        await page.waitForSelector('.map-price-pill, .maplibregl-canvas', { timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(500);
        const overlap = await page.evaluate(() => {
          const zoom = document.querySelector('.maplibregl-ctrl-top-right');
          if (!zoom || getComputedStyle(zoom).display === 'none') return [];
          const zoomBox = zoom.getBoundingClientRect();
          return [...document.querySelectorAll('.map-price-pill')].flatMap(pill => {
            const rect = pill.getBoundingClientRect();
            if (rect.width < 2 || rect.height < 2) return [];
            const hit = rect.left < zoomBox.right + 6 && rect.right > zoomBox.left - 6 && rect.top < zoomBox.bottom + 6 && rect.bottom > zoomBox.top - 6;
            return hit ? [(pill.textContent || '').trim()] : [];
          });
        });
        const label = route + ' at ' + viewport.width + 'x' + viewport.height;
        if (overlap.length) throw new Error(label + ' price pill overlaps the map zoom control: ' + overlap.join(', '));
        const attrib = await page.locator('.maplibregl-ctrl-attrib-button').first().boundingBox().catch(() => null);
        if (attrib && (attrib.height < 44 || attrib.width < 44)) {
          throw new Error(label + ' map attribution tap target under 44px: ' + Math.round(attrib.width) + 'x' + Math.round(attrib.height));
        }
        const clippedAttrib = await page.evaluate(() => {
          const button = document.querySelector('.maplibregl-ctrl-attrib-button');
          const canvas = document.querySelector('.maplibregl-canvas');
          const shell = document.querySelector('.prime-app-shell');
          if (!button || !canvas || !shell) return null;
          const chrome = ['.consent-banner', '.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
            .map(sel => document.querySelector(sel))
            .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1)
            .map(node => node.getBoundingClientRect().top);
          const limit = Math.min(shell.getBoundingClientRect().bottom, ...(chrome.length ? chrome : [shell.getBoundingClientRect().bottom]));
          const rect = button.getBoundingClientRect();
          const canvasBox = canvas.getBoundingClientRect();
          return {
            buttonTop: rect.top,
            buttonBottom: rect.bottom,
            canvasBottom: canvasBox.bottom,
            limit,
            visible: rect.width > 1 && rect.height > 1,
          };
        });
        if (clippedAttrib && clippedAttrib.visible && (
          clippedAttrib.buttonBottom > clippedAttrib.canvasBottom + 0.5
          || (clippedAttrib.buttonTop < clippedAttrib.limit - 1 && clippedAttrib.buttonBottom > clippedAttrib.limit + 0.5)
        )) {
          throw new Error(label + ' map attribution button is clipped by the map or docked chrome');
        }
        const attribPaint = await page.evaluate(() => {
          const button = document.querySelector('.maplibregl-ctrl-attrib-button');
          if (!button || getComputedStyle(button).display === 'none') return null;
          const style = getComputedStyle(button);
          const size = Number.parseFloat(style.backgroundSize);
          return { repeat: style.backgroundRepeat, size };
        });
        if (attribPaint && attribPaint.repeat !== 'no-repeat') {
          throw new Error(label + ' map attribution icon is tiled');
        }
        if (attribPaint && (!Number.isFinite(attribPaint.size) || attribPaint.size > 28)) {
          throw new Error(label + ' map attribution icon is stretched past the control');
        }
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/sold/SYN-LON-0001/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const fields = await page.evaluate(() => {
      const email = document.querySelector('.sold-gate-form input[name="email"]');
      const password = document.querySelector('.sold-gate-form input[name="password"]');
      const emailLabel = email && email.closest('label');
      const passwordLabel = password && password.closest('label');
      if (!email || !password || !emailLabel || !passwordLabel) return null;
      return {
        emailTop: email.getBoundingClientRect().top,
        passwordTop: password.getBoundingClientRect().top,
        emailLabelTop: emailLabel.getBoundingClientRect().top,
        passwordLabelTop: passwordLabel.getBoundingClientRect().top,
      };
    });
    if (!fields) throw new Error('sold detail sign-in fields are missing at 1440px');
    if (Math.abs(fields.emailTop - fields.passwordTop) > 2 || Math.abs(fields.emailLabelTop - fields.passwordLabelTop) > 2) {
      throw new Error('sold detail password label is misaligned');
    }
    if (errors.length) throw new Error('sold detail alignment console error: ' + errors[0]);
  }, 900);

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/sold/SYN-LON-0001/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const create = await page.evaluate(() => {
        const node = document.querySelector('.sold-gate-create');
        const shell = document.querySelector('.prime-app-shell');
        const banner = document.querySelector('.consent-banner');
        if (!node || !shell) return null;
        const limit = Math.min(shell.getBoundingClientRect().bottom, banner ? banner.getBoundingClientRect().top : shell.getBoundingClientRect().bottom);
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, limit };
      });
      if (!create) throw new Error('sold detail create-account line is missing at ' + viewport.width);
      if (create.top > 40 && create.top < create.limit - 1 && create.bottom > create.limit + 0.5) {
        throw new Error('sold detail create-account line is sliced by docked chrome at ' + viewport.width + 'px');
      }
      const session = await page.evaluate(() => {
        const node = document.querySelector('.sold-gate-session');
        const shell = document.querySelector('.prime-app-shell');
        const banner = document.querySelector('.consent-banner');
        if (!node || !shell) return null;
        const limit = Math.min(shell.getBoundingClientRect().bottom, banner ? banner.getBoundingClientRect().top : shell.getBoundingClientRect().bottom);
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, limit };
      });
      if (session && session.top > 40 && session.top < session.limit - 1 && session.bottom > session.limit + 0.5) {
        throw new Error('sold detail session line is sliced by docked chrome at ' + viewport.width + 'px');
      }
      if (errors.length) throw new Error('sold detail create-account console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/?q=london%20ontario', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const card = await page.evaluate(() => {
        const address = document.querySelector('.listing-card-address');
        const broker = document.querySelector('.listing-card-broker');
        const shell = document.querySelector('.prime-app-shell');
        const chrome = ['.consent-banner', '.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
          .map(sel => document.querySelector(sel))
          .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1)
          .map(node => node.getBoundingClientRect().top);
        if (!address || !shell) return null;
        const limit = Math.min(shell.getBoundingClientRect().bottom, ...(chrome.length ? chrome : [shell.getBoundingClientRect().bottom]));
        const addressBox = address.getBoundingClientRect();
        const brokerBox = broker ? broker.getBoundingClientRect() : null;
        return {
          limit,
          addressTop: addressBox.top,
          addressBottom: addressBox.bottom,
          brokerTop: brokerBox ? brokerBox.top : null,
          brokerBottom: brokerBox ? brokerBox.bottom : null,
        };
      });
      if (!card) throw new Error('query search listing card is missing at ' + viewport.width);
      if (card.addressTop > 40 && card.addressTop < card.limit - 1 && card.addressBottom > card.limit + 0.5) {
        throw new Error('query search listing address is sliced by docked chrome at ' + viewport.width + 'px');
      }
      if (card.brokerTop != null && card.brokerTop > 40 && card.brokerTop < card.limit - 1 && card.brokerBottom > card.limit + 0.5) {
        throw new Error('query search brokerage line is sliced by docked chrome at ' + viewport.width + 'px');
      }
      const city = await page.evaluate(() => {
        const node = document.querySelector('.listing-card-city');
        const shell = document.querySelector('.prime-app-shell');
        const chrome = ['.consent-banner', '.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
          .map(sel => document.querySelector(sel))
          .filter(item => item && getComputedStyle(item).display !== 'none' && item.getBoundingClientRect().height > 1)
          .map(item => item.getBoundingClientRect().top);
        if (!node || !shell) return null;
        const limit = Math.min(shell.getBoundingClientRect().bottom, ...(chrome.length ? chrome : [shell.getBoundingClientRect().bottom]));
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, limit };
      });
      if (city && city.top > 40 && city.top < city.limit - 1 && city.bottom > city.limit + 0.5) {
        throw new Error('query search city line is sliced by docked chrome at ' + viewport.width + 'px');
      }
      if (errors.length) throw new Error('query search card console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/?q=zzzz-no-match', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const empty = await page.locator('main').innerText();
      if (!/No active listings matched 'zzzz-no-match'/.test(empty)) throw new Error('empty listings search state missing at ' + viewport.width);
      if (!/Reset all/.test(empty)) throw new Error('empty listings search is missing Reset all at ' + viewport.width);
      const notice = await page.evaluate(() => {
        const node = [...document.querySelectorAll('.fine-print p, p')].find(item => /This search does not provide full access to PropTx/.test(item.textContent || ''));
        const shell = document.querySelector('.prime-app-shell');
        const chrome = ['.consent-banner', '.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
          .map(sel => document.querySelector(sel))
          .filter(item => item && getComputedStyle(item).display !== 'none' && item.getBoundingClientRect().height > 1)
          .map(item => item.getBoundingClientRect().top);
        if (!node || !shell) return null;
        const limit = Math.min(shell.getBoundingClientRect().bottom, ...(chrome.length ? chrome : [shell.getBoundingClientRect().bottom]));
        const rect = node.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, limit };
      });
      if (!notice) throw new Error('empty listings search is missing the PropTx notice at ' + viewport.width);
      if (notice.top > 40 && notice.top < notice.limit - 1 && notice.bottom > notice.limit + 0.5) {
        throw new Error('empty listings PropTx notice is sliced by docked chrome at ' + viewport.width + 'px');
      }
      if (errors.length) throw new Error('empty listings search console error: ' + errors[0]);
    }, viewport.height);

    for (const route of ['/london/', '/grand-bend/']) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const input = page.locator('.area-search-field input, input[aria-label="Search listings"]').first();
        await input.fill('zzzz-no-match');
        await page.waitForTimeout(400);
        const text = await page.locator('body').innerText();
        if (!/Nothing is listed in this search right now/.test(text)) {
          throw new Error(route + ' empty area search is missing the empty state at ' + viewport.width);
        }
        if (!/Reset all/.test(text)) throw new Error(route + ' empty area search is missing Reset all at ' + viewport.width);
        const sliced = await page.evaluate(() => {
          const shell = document.querySelector('.prime-app-shell');
          if (!shell) return ['missing shell'];
          const chrome = ['.consent-banner', '.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
            .map(sel => document.querySelector(sel))
            .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1)
            .map(node => node.getBoundingClientRect().top);
          const limit = Math.min(shell.getBoundingClientRect().bottom, ...(chrome.length ? chrome : [shell.getBoundingClientRect().bottom]));
          const hits = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            const label = (node.textContent || '').replace(/\s+/g, ' ').trim();
            if (!label) continue;
            const el = node.parentElement;
            if (!el || el.closest('.consent-banner, .proto-mobile-bar, .listing-mobile-bar, .context-bar, .site-chrome, .search-map-pins, script, style, noscript')) continue;
            const box = el.getBoundingClientRect();
            if (box.width < 2 || box.height < 2) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const rect of range.getClientRects()) {
              if (rect.width < 2 || rect.height < 2) continue;
              if (rect.top > 40 && rect.top < limit - 1 && rect.bottom > limit + 0.5) hits.push(label.slice(0, 48));
            }
          }
          return hits.slice(0, 4);
        });
        if (sliced.length) throw new Error(route + ' empty area search glyph is sliced by docked chrome at ' + viewport.width + 'px: ' + sliced.join(' | '));
        const emptyNote = await page.evaluate(() => {
          const shell = document.querySelector('.prime-app-shell');
          const chrome = ['.consent-banner', '.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
            .map(sel => document.querySelector(sel))
            .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1)
            .map(node => node.getBoundingClientRect().top);
          if (!shell) return null;
          const limit = Math.min(shell.getBoundingClientRect().bottom, ...(chrome.length ? chrome : [shell.getBoundingClientRect().bottom]));
          const note = [...document.querySelectorAll('.search-map-note')].find(node => /TRREB IDX/.test(node.textContent || ''));
          const whole = [...document.querySelectorAll('button')].find(node => /Show the whole area/.test(node.textContent || ''));
          const box = node => {
            if (!node) return null;
            const rect = node.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, height: rect.height };
          };
          return { limit, note: box(note), whole: box(whole) };
        });
        if (emptyNote && emptyNote.note && emptyNote.note.top < emptyNote.limit - 1 && emptyNote.note.bottom > emptyNote.limit + 0.5) {
          throw new Error(route + ' empty area TRREB line is sliced by docked chrome at ' + viewport.width + 'px');
        }
        if (emptyNote && emptyNote.whole && emptyNote.whole.height > 8 && emptyNote.whole.top < emptyNote.limit - 1 && emptyNote.whole.bottom > emptyNote.limit + 0.5) {
          throw new Error(route + ' empty area Show the whole area control is sliced by docked chrome at ' + viewport.width + 'px');
        }
        await page.getByRole('button', { name: 'Reset all' }).first().click();
        await page.waitForTimeout(300);
        const restored = await page.locator('body').innerText();
        if (/Nothing is listed in this search right now/.test(restored) || !/Synthetic|Fixture/.test(restored)) {
          throw new Error(route + ' area Reset all did not restore synthetic listings at ' + viewport.width);
        }
        if (errors.length) throw new Error(route + ' empty area search console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  const hubRoutes = ['/waterfront/', '/luxury/', '/estates/', '/farms/', '/commercial/', '/new-development/', '/recreational/', '/investing/'];
  for (const viewport of viewports) {
    for (const route of hubRoutes) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const field = await page.evaluate(() => {
          const input = document.querySelector('.asset-hub-search-field input, .asset-hub-search input[name="q"]');
          if (!(input instanceof HTMLInputElement)) return null;
          const style = getComputedStyle(input);
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          context.font = style.font;
          const textWidth = context.measureText(input.placeholder).width;
          const available = input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          return { placeholder: input.placeholder, textWidth, available };
        });
        const label = route + ' search placeholder at ' + viewport.width + 'x' + viewport.height;
        if (!field) throw new Error(label + ' is missing');
        if (field.textWidth > field.available + 1) throw new Error(label + ' is clipped: ' + field.placeholder);
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      await page.evaluate(() => {
        const tabs = document.querySelector('.listing-jump-tabs');
        const shell = document.querySelector('.prime-app-shell');
        if (!(tabs instanceof HTMLElement) || !(shell instanceof HTMLElement)) return;
        const top = tabs.getBoundingClientRect().top - shell.getBoundingClientRect().top + shell.scrollTop - 72;
        shell.scrollTo(0, Math.max(0, top));
      });
      await page.waitForTimeout(200);
      const partial = await page.evaluate(() => {
        const nav = document.querySelector('.listing-jump-tabs');
        if (!nav) return ['missing jump tabs'];
        const navBox = nav.getBoundingClientRect();
        return [...nav.querySelectorAll('a')].flatMap(link => {
          const rect = link.getBoundingClientRect();
          const visible = Math.min(rect.right, navBox.right, window.innerWidth) - Math.max(rect.left, navBox.left, 0);
          if (visible > 1 && visible < rect.width - 1) return [(link.textContent || '').trim()];
          if (rect.top < navBox.bottom && rect.bottom > navBox.top && (rect.left < -1 || rect.right > window.innerWidth + 1)) return [(link.textContent || '').trim()];
          return [];
        });
      });
      if (partial.length) throw new Error('listing jump tab label is clipped at ' + viewport.width + 'px: ' + partial.join(', '));
      if (errors.length) throw new Error('listing jump label console error: ' + errors[0]);
    }, viewport.height);
  }

  for (const viewport of viewports) {
    for (const route of ['/listings/?q=london%20ontario', '/listings/?q=London%2C%20ON', '/listings/?q=Byron', '/listings/?q=Komoka']) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const broker = await page.evaluate(() => {
          const banner = document.querySelector('.consent-banner');
          const bannerTop = banner && getComputedStyle(banner).display !== 'none' ? banner.getBoundingClientRect().top : window.innerHeight;
          const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
            .map(sel => document.querySelector(sel))
            .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1);
          const barTop = bars.length ? Math.min(...bars.map(node => node.getBoundingClientRect().top)) : window.innerHeight;
          const shell = document.querySelector('.prime-app-shell');
          const limit = Math.min(bannerTop, barTop, shell ? shell.getBoundingClientRect().bottom : window.innerHeight);
          const node = document.querySelector('.listing-card-broker');
          if (!node) return { missing: true, limit };
          const rect = node.getBoundingClientRect();
          return { text: (node.textContent || '').trim(), top: rect.top, bottom: rect.bottom, limit, height: rect.height };
        });
        const label = route + ' brokerage at ' + viewport.width + 'x' + viewport.height;
        if (broker.missing) throw new Error(label + ' is missing');
        if (broker.top < broker.limit - 1 && broker.bottom > broker.limit + 0.5) throw new Error(label + ' is sliced by docked chrome: ' + broker.text);
        if (viewport.width >= 1440 && broker.bottom > broker.limit + 0.5) throw new Error(label + ' sits under the cookie banner: ' + broker.text);
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    for (const route of ['/our-team/', '/find-an-agent/']) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const report = await page.evaluate(() => {
          const lum = (value) => {
            const parts = String(value).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
            if (!parts) return 1;
            const channel = (raw) => {
              const c = Number(raw) / 255;
              return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
            };
            return 0.2126 * channel(parts[1]) + 0.7152 * channel(parts[2]) + 0.0722 * channel(parts[3]);
          };
          const ratio = (fg, bg) => {
            const lighter = Math.max(lum(fg), lum(bg));
            const darker = Math.min(lum(fg), lum(bg));
            return (lighter + 0.05) / (darker + 0.05);
          };
          const title = document.querySelector('.agent-card .title');
          const kicker = [...document.querySelectorAll('.hc-kicker')].find(node => (node.textContent || '').trim() === 'OUR FOUNDERS');
          const chips = [...document.querySelectorAll('.team-filters button')].map(node => {
            const rect = node.getBoundingClientRect();
            return { text: (node.textContent || '').trim(), left: rect.left, right: rect.right, width: window.innerWidth };
          });
          return {
            title: title ? ratio(getComputedStyle(title).color, getComputedStyle(title.parentElement).backgroundColor === 'rgba(0, 0, 0, 0)' ? 'rgb(255, 255, 255)' : getComputedStyle(title).backgroundColor) : 0,
            titleColor: title ? getComputedStyle(title).color : '',
            kicker: kicker ? ratio(getComputedStyle(kicker).color, 'rgb(250, 248, 245)') : 0,
            chips,
          };
        });
        const label = route + ' at ' + viewport.width + 'x' + viewport.height;
        if (report.title < 4.5) throw new Error(label + ' Realtor label contrast is below 4.5:1');
        if (report.kicker < 4.5) throw new Error(label + ' founders kicker contrast is below 4.5:1');
        if (viewport.width <= 768) {
          const hidden = report.chips.filter(chip => chip.left < -1 || chip.right > chip.width + 1);
          if (hidden.length) throw new Error(label + ' specialist filter chip is outside the viewport: ' + hidden[0].text);
        }
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/market-insights/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const ratio = await page.evaluate(() => {
        const node = document.querySelector('.insights-kpis strong');
        if (!node) return 0;
        const lum = (value) => {
          const parts = String(value).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          if (!parts) return 1;
          const channel = (raw) => {
            const c = Number(raw) / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          };
          return 0.2126 * channel(parts[1]) + 0.7152 * channel(parts[2]) + 0.0722 * channel(parts[3]);
        };
        const fg = lum(getComputedStyle(node).color);
        const bg = lum('rgb(255, 255, 255)');
        const lighter = Math.max(fg, bg);
        const darker = Math.min(fg, bg);
        return (lighter + 0.05) / (darker + 0.05);
      });
      if (ratio < 4.5) throw new Error('market insights KPI contrast is below 4.5:1 at ' + viewport.width + 'px');
      if (errors.length) throw new Error('market insights contrast console error: ' + errors[0]);
    }, viewport.height);
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/communities/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const sliver = await page.evaluate(() => {
        const shell = document.querySelector('.prime-app-shell');
        const banner = document.querySelector('.consent-banner');
        const limit = Math.min(
          shell ? shell.getBoundingClientRect().bottom : window.innerHeight,
          banner && getComputedStyle(banner).display !== 'none' ? banner.getBoundingClientRect().top : window.innerHeight,
        );
        return [...document.querySelectorAll('.market-submarkets a')].flatMap(node => {
          const rect = node.getBoundingClientRect();
          let top = rect.top;
          let bottom = rect.bottom;
          let parent = node.parentElement;
          while (parent && parent !== document.body) {
            const style = getComputedStyle(parent);
            if (/(auto|scroll|hidden|clip)/.test(style.overflowY) || /(auto|scroll|hidden|clip)/.test(style.overflow)) {
              const box = parent.getBoundingClientRect();
              top = Math.max(top, box.top);
              bottom = Math.min(bottom, box.bottom);
            }
            parent = parent.parentElement;
          }
          const visible = bottom - top;
          if (visible > 1 && visible < rect.height - 1 && top < limit + 1) return [(node.textContent || '').trim()];
          return [];
        });
      });
      if (sliver.length) throw new Error('communities chip is sliced by docked chrome at ' + viewport.width + 'px: ' + sliver[0]);
      if (errors.length) throw new Error('communities chip console error: ' + errors[0]);
    }, viewport.height);
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/komoka/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      await page.waitForSelector('.maplibregl-canvas, [data-board-map="true"], .area-board', { timeout: 12000 }).catch(() => {});
      const board = await page.evaluate(() => ({
        map: Boolean(document.querySelector('.area-board .search-map, .area-board .maplibregl-canvas')),
        list: Boolean(document.querySelector('.area-board .search-list')),
        listing: /Synthetic Komoka/.test(document.body.innerText),
      }));
      if (!board.map) throw new Error('Komoka community board is missing a map at ' + viewport.width + 'px');
      if (!board.list) throw new Error('Komoka community board is missing the listing pane at ' + viewport.width + 'px');
      if (!board.listing) throw new Error('Komoka community board is missing the synthetic Komoka listing at ' + viewport.width + 'px');
      if (errors.length) throw new Error('Komoka board console error: ' + errors[0]);
    }, viewport.height);
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/komoka/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const sliced = await page.evaluate(() => {
        const shell = document.querySelector('.prime-app-shell');
        const banner = document.querySelector('.consent-banner');
        const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
          .map(sel => document.querySelector(sel))
          .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1);
        const limit = Math.min(
          shell ? shell.getBoundingClientRect().bottom : window.innerHeight,
          bars.length ? Math.min(...bars.map(node => node.getBoundingClientRect().top)) : window.innerHeight,
          banner && getComputedStyle(banner).display !== 'none' ? banner.getBoundingClientRect().top : window.innerHeight,
        );
        const nodes = [
          document.querySelector('.submarket-page .pilot-stat, .area-board .pilot-stat'),
          ...document.querySelectorAll('.area-board button'),
        ].filter(Boolean);
        return nodes.flatMap(node => {
          const rect = node.getBoundingClientRect();
          if (rect.width < 2 || rect.height < 2) return [];
          if (rect.top < limit - 1 && rect.bottom > limit + 1) return [(node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60)];
          return [];
        });
      });
      if (sliced.length) throw new Error('Komoka board control is sliced by docked chrome at ' + viewport.width + 'px: ' + sliced[0]);
      const countText = await page.locator('[data-listing-count]').innerText().catch(() => '');
      if (countText && /\b1 active listings\b/.test(countText)) {
        throw new Error('Komoka count uses plural copy for one listing at ' + viewport.width + 'px');
      }
      if (errors.length) throw new Error('Komoka board clearance console error: ' + errors[0]);
    }, viewport.height);
  }

  for (const viewport of viewports) {
    for (const check of [
      { route: '/kilworth/', own: 'Synthetic Kilworth', foreign: 'Synthetic Komoka' },
      { route: '/london/lambeth/', own: 'Synthetic Lambeth', foreign: '12 Synthetic Street' },
    ]) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + check.route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        await page.waitForSelector('.maplibregl-canvas, [data-board-map="true"], .area-board', { timeout: 12000 }).catch(() => {});
        const board = await page.evaluate(() => ({
          map: Boolean(document.querySelector('.area-board .search-map, .area-board .maplibregl-canvas')),
          list: Boolean(document.querySelector('.area-board .search-list')),
          text: document.body.innerText || '',
        }));
        const label = check.route + ' community board at ' + viewport.width + 'x' + viewport.height;
        if (!board.map) throw new Error(label + ' is missing a map');
        if (!board.list) throw new Error(label + ' is missing the listing pane');
        if (!board.text.includes(check.own)) throw new Error(label + ' is missing ' + check.own);
        if (board.text.includes(check.foreign)) throw new Error(label + ' shows a listing from another community: ' + check.foreign);
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      for (const route of newSubmarketPaths()) {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        await page.waitForSelector('.area-board .search-split', { timeout: 12000 }).catch(() => {});
        const board = await page.evaluate(() => {
          const shell = document.querySelector('.prime-app-shell');
          const map = document.querySelector('.area-board .search-map');
          const rect = map ? map.getBoundingClientRect() : null;
          return {
            map: Boolean(map),
            list: Boolean(document.querySelector('.area-board .search-list')),
            mapTop: rect ? rect.top : 9999,
            mapBottom: rect ? rect.bottom : 0,
            shellBottom: shell ? shell.getBoundingClientRect().bottom : 0,
            mapSearchVisible: (() => {
              const link = [...document.querySelectorAll('.submarket-search-links a')].find(node => /Map Search/.test(node.textContent || ''));
              if (!link) return false;
              const box = link.getBoundingClientRect();
              return box.width > 40 && box.left >= 0 && box.right <= window.innerWidth + 1;
            })(),
            heroBottom: (() => {
              const hero = document.querySelector('.submarket-poi-hero');
              return hero ? hero.getBoundingClientRect().bottom : 0;
            })(),
            copyBottom: (() => {
              const nodes = [document.querySelector('.submarket-poi-hero h1'), document.querySelector('.submarket-lede')].filter(Boolean);
              return nodes.length ? Math.max(...nodes.map(node => node.getBoundingClientRect().bottom)) : 0;
            })(),
          };
        });
        if (!board.map || !board.list) {
          throw new Error(route + ' community board is missing the map and list at ' + viewport.width + 'px');
        }
        if (viewport.width <= 768 && board.mapTop > board.shellBottom - 80) {
          throw new Error(route + ' community map is below the first screen at ' + viewport.width + 'px');
        }
        if (viewport.width === 768 && board.copyBottom > board.heroBottom + 1) {
          throw new Error(route + ' community hero copy is clipped at ' + viewport.width + 'px');
        }
        if (viewport.width <= 390 && board.mapTop < board.shellBottom - 8 && board.mapBottom > board.shellBottom + 1) {
          throw new Error(route + ' community map runs under the docked chrome at ' + viewport.width + 'px');
        }
        if (viewport.width <= 390 && !board.mapSearchVisible) {
          throw new Error(route + ' community Map Search link is clipped at ' + viewport.width + 'px');
        }
        await page.evaluate(() => {
          const node = document.querySelector('.area-board .search-map');
          const shell = document.querySelector('.prime-app-shell');
          if (!(node instanceof HTMLElement) || !(shell instanceof HTMLElement)) return;
          const top = node.getBoundingClientRect().top - shell.getBoundingClientRect().top + shell.scrollTop - 80;
          shell.scrollTo(0, Math.max(0, top));
        });
        await page.waitForTimeout(400);
        const fitted = await page.evaluate(() => {
          const map = document.querySelector('.area-board .search-map');
          const mapBox = map ? map.getBoundingClientRect() : null;
          const pills = [...document.querySelectorAll('.area-board .map-price-pill')].map(node => {
            const rect = node.getBoundingClientRect();
            return {
              text: (node.textContent || '').trim(),
              inside: Boolean(mapBox) && rect.top >= mapBox.top - 1 && rect.bottom <= mapBox.bottom + 1 && rect.left >= mapBox.left - 1 && rect.right <= mapBox.right + 1,
            };
          });
          const count = document.querySelector('[data-listing-count] strong');
          return {
            mapHeight: mapBox ? mapBox.height : 0,
            pills,
            cards: document.querySelectorAll('.area-board .search-list .listing-card').length,
            count: count ? Number(String(count.textContent || '').replace(/[^\d]/g, '')) : 0,
            listHidden: (() => {
              const list = document.querySelector('.area-board .search-list');
              return !list || getComputedStyle(list).display === 'none';
            })(),
          };
        });
        if (viewport.width === 768 && fitted.mapHeight < 240) {
          throw new Error(route + ' community map collapsed below a usable height at ' + viewport.width + 'px: ' + Math.round(fitted.mapHeight));
        }
        if (fitted.pills.some(pill => !pill.inside)) {
          throw new Error(route + ' community price pill is outside the map at ' + viewport.width + 'px');
        }
        if (fitted.count > 0 && !fitted.listHidden && fitted.cards < 1) {
          throw new Error(route + ' community list is empty while the map has listings at ' + viewport.width + 'px');
        }
      }
      if (errors.length) throw new Error('submarket board console error: ' + errors[0]);
    }, viewport.height);
  }

  for (const viewport of viewports) {
    for (const route of ['/london/', '/komoka/', '/listings/?view=map']) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const decline = page.locator('.consent-banner button', { hasText: 'Decline' });
        if (await decline.count()) await decline.click();
        await page.waitForTimeout(400);
        const mapBox = await page.evaluate(() => {
          const panel = document.querySelector('.search-map');
          const rect = panel ? panel.getBoundingClientRect() : null;
          return { height: rect ? Math.round(rect.height) : 0, viewport: window.innerHeight };
        });
        const label = route + ' map after consent decline at ' + viewport.width + 'x' + viewport.height;
        if (mapBox.height < 180 || mapBox.height > mapBox.viewport) {
          throw new Error(label + ' height is unusable: ' + mapBox.height);
        }
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/?view=map', { waitUntil: 'domcontentloaded' });
      await settle(page);
      await page.waitForSelector('.listing-card button, .save-heart', { timeout: 12000 }).catch(() => {});
      const sliced = await page.evaluate(() => {
        const shell = document.querySelector('.prime-app-shell');
        const banner = document.querySelector('.consent-banner');
        const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
          .map(sel => document.querySelector(sel))
          .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1);
        const limit = Math.min(
          shell ? shell.getBoundingClientRect().bottom : window.innerHeight,
          bars.length ? Math.min(...bars.map(node => node.getBoundingClientRect().top)) : window.innerHeight,
          banner && getComputedStyle(banner).display !== 'none' ? banner.getBoundingClientRect().top : window.innerHeight,
        );
        return [...document.querySelectorAll('.listing-card button, .save-heart')].flatMap(node => {
          const rect = node.getBoundingClientRect();
          if (rect.width < 2 || rect.height < 2) return [];
          if (rect.top < limit - 1 && rect.bottom > limit + 1) return [(node.getAttribute('aria-label') || node.textContent || 'save').trim()];
          return [];
        });
      });
      if (sliced.length) throw new Error('map save heart is sliced by docked chrome at ' + viewport.width + 'px: ' + sliced[0]);
      if (errors.length) throw new Error('map save heart console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const sliced = await page.evaluate(() => {
        const shell = document.querySelector('.prime-app-shell');
        const banner = document.querySelector('.consent-banner');
        const bars = ['.context-bar', '.proto-mobile-bar', '.listing-mobile-bar']
          .map(sel => document.querySelector(sel))
          .filter(node => node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 1);
        const limit = Math.min(
          shell ? shell.getBoundingClientRect().bottom : window.innerHeight,
          bars.length ? Math.min(...bars.map(node => node.getBoundingClientRect().top)) : window.innerHeight,
          banner && getComputedStyle(banner).display !== 'none' ? banner.getBoundingClientRect().top : window.innerHeight,
        );
        return [...document.querySelectorAll('.listings-page .fine-print p')].flatMap(node => {
          const rect = node.getBoundingClientRect();
          if (rect.width < 2 || rect.height < 2) return [];
          if (rect.top < limit - 1 && rect.bottom > limit + 1) return [(node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60)];
          return [];
        });
      });
      if (sliced.length) throw new Error('listings compliance line is sliced by docked chrome at ' + viewport.width + 'px: ' + sliced[0]);
      if (errors.length) throw new Error('listings compliance console error: ' + errors[0]);
    }, viewport.height);
  }

  const openHouseCopy = 'Open House Sun, Jan 10, 2:00 to 4:00 PM';
  for (const viewport of viewports) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/SYNTHLONDON1/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const detail = await page.evaluate(() => ({
        line: (document.querySelector('.listing-open-house')?.textContent || '').replace(/\s+/g, ' ').trim(),
        badge: (document.querySelector('.listing-open-house-badge')?.textContent || '').replace(/\s+/g, ' ').trim(),
        raw: document.body.innerText,
      }));
      const label = 'listing detail at ' + viewport.width + 'x' + viewport.height;
      if (detail.line !== openHouseCopy) throw new Error(label + ' open house is not buyer-friendly Toronto time: ' + detail.line);
      if (detail.badge && detail.badge !== openHouseCopy) throw new Error(label + ' open house badge is not buyer-friendly Toronto time: ' + detail.badge);
      if (/2027-01-10|14:00 to 16:00/.test(detail.raw)) throw new Error(label + ' still shows a raw open house date');
      if (errors.length) throw new Error(label + ' open house console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const card = await page.evaluate(() => (document.querySelector('.listing-card-open-house')?.textContent || '').replace(/\s+/g, ' ').trim());
      if (card !== openHouseCopy) throw new Error('listing card at ' + viewport.width + 'x' + viewport.height + ' open house is not buyer-friendly Toronto time: ' + card);
      if (errors.length) throw new Error('listing card open house console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const logo = await page.evaluate(async () => {
        const img = document.querySelector('.site-chrome .prime-nav img');
        if (!img) return { missing: true };
        if (!img.complete) await new Promise(resolve => { img.onload = resolve; img.onerror = resolve; });
        const blend = getComputedStyle(img).mixBlendMode;
        const rect = img.getBoundingClientRect();
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(rect.width));
        canvas.height = Math.max(1, Math.round(rect.height));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const inkAt = (x, y) => {
          if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return false;
          const i = (y * canvas.width + x) * 4;
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          return b > r + 8 && b > g + 2 && r < 210;
        };
        let grey = 0;
        let navy = 0;
        for (let y = 0; y < canvas.height; y += 1) {
          for (let x = 0; x < canvas.width; x += 1) {
            const i = (y * canvas.width + x) * 4;
            const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
            if (b > r + 20 && b > 40 && r < 80) navy += 1;
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            if (!(sat < 18 && r > 150 && r < 236 && g > 150 && b > 150)) continue;
            let nearInk = false;
            for (let dy = -2; dy <= 2 && !nearInk; dy += 1) {
              for (let dx = -2; dx <= 2; dx += 1) {
                if (inkAt(x + dx, y + dy)) { nearInk = true; break; }
              }
            }
            if (!nearInk) grey += 1;
          }
        }
        return { missing: false, blend, grey, navy, width: rect.width, height: rect.height, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight };
      });
      const label = 'header logo at ' + viewport.width + 'x' + viewport.height;
      if (logo.missing) throw new Error(label + ' is missing');
      if (logo.blend && logo.blend !== 'normal') throw new Error(label + ' still uses blend mode ' + logo.blend);
      if (logo.naturalWidth < logo.naturalHeight) throw new Error(label + ' asset is still a padded square');
      if (logo.navy < 40) throw new Error(label + ' wordmark is missing');
      if (logo.grey > 8) throw new Error(label + ' has a grey smudge behind the mark: ' + logo.grey);
      if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
    }, viewport.height);
  }

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/account/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const phone = await page.evaluate(() => {
      const shell = document.querySelector('.prime-app-shell');
      const banner = document.querySelector('.consent-banner');
      const limit = Math.min(
        shell ? shell.getBoundingClientRect().bottom : window.innerHeight,
        banner && getComputedStyle(banner).display !== 'none' ? banner.getBoundingClientRect().top : window.innerHeight,
      );
      const field = [...document.querySelectorAll('label')].find(node => /Phone \(optional\)/.test(node.textContent || ''));
      if (!field) return null;
      const rect = field.getBoundingClientRect();
      return { top: rect.top, limit };
    });
    if (!phone) throw new Error('account phone field is missing at 390px');
    if (phone.top < phone.limit + 12) throw new Error('account phone field is not fully below docked chrome at 390px: ' + Math.round(phone.top) + ' vs ' + Math.round(phone.limit));
    if (errors.length) throw new Error('account phone clearance console error: ' + errors[0]);
  }, 844);
}

async function campaignClearance(page) {
  return page.evaluate(() => {
    const banner = document.querySelector('.consent-banner');
    const shell = document.querySelector('.prime-app-shell');
    if (!banner || !shell) return { missing: true, problems: ['missing chrome'] };
    const bannerBox = banner.getBoundingClientRect();
    const shellBox = shell.getBoundingClientRect();
    const problems = [...document.querySelectorAll('a, button, input, select, textarea, summary, .mr-opt')].filter(node => {
      if (node.closest('.consent-banner') || node.closest('.context-bar') || node.closest('.proto-mobile-bar') || node.closest('.mr-honeypot')) return false;
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const details = node.closest('details');
      if (details && !details.open && node.tagName === 'A') return false;
      const rect = node.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return false;
      if (!(rect.bottom > shellBox.top + 1 && rect.top < shellBox.bottom - 1)) return false;
      return bannerBox.top - rect.bottom < 16 || rect.bottom > shellBox.bottom + 0.5;
    }).map(node => (node.textContent || node.getAttribute('name') || node.tagName).trim().slice(0, 40));
    return {
      missing: false,
      bannerHeight: bannerBox.height,
      bannerTop: bannerBox.top,
      shellBottom: shellBox.bottom,
      problems,
    };
  });
}

async function assertWave16(browser) {
  for (const viewport of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/market-report/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const first = await page.evaluate(() => {
        const banner = document.querySelector('.consent-banner');
        const shell = document.querySelector('.prime-app-shell');
        const headline = document.querySelector('.market-report h1');
        const promise = document.querySelector('.mr-lede-phone');
        const options = [...document.querySelectorAll('.mr-card fieldset:first-of-type .mr-opt')];
        const bannerTop = banner ? banner.getBoundingClientRect().top : 0;
        const shellBottom = shell ? shell.getBoundingClientRect().bottom : 0;
        return {
          headline: headline ? headline.getBoundingClientRect().bottom > 0 && headline.getBoundingClientRect().top < shellBottom : false,
          promise: promise ? promise.textContent.trim() : '',
          promiseLines: promise ? promise.getClientRects().length : 0,
          promiseVisible: promise ? getComputedStyle(promise).display !== 'none' && promise.getBoundingClientRect().bottom < shellBottom : false,
          options: options.map(node => {
            const rect = node.getBoundingClientRect();
            return { text: node.textContent.trim(), height: rect.height, bottom: rect.bottom, clear: bannerTop - rect.bottom, inView: rect.top >= 0 && rect.bottom <= shellBottom + 0.5 };
          }),
          bannerHeight: banner ? banner.getBoundingClientRect().height : 0,
        };
      });
      const label = 'market report first screen at ' + viewport.width + 'x' + viewport.height;
      if (!first.headline) throw new Error(label + ' is missing the headline');
      if (!first.promiseVisible || first.promiseLines !== 1 || !/plain words/.test(first.promise)) throw new Error(label + ' is missing the one-line promise');
      if (first.options.length !== 3) throw new Error(label + ' is missing the first question');
      for (const option of first.options) {
        if (!option.inView) throw new Error(label + ' hides ' + option.text);
        if (option.height < 44) throw new Error(label + ' tap target under 44px: ' + option.text);
        if (option.clear < 16) throw new Error(label + ' ' + option.text + ' is within 16px of the cookie bar');
      }
      if (first.bannerHeight > 60) throw new Error(label + ' cookie bar is taller than the compact phone bar');
      if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
    }, viewport.height);
  }

  await withPage(browser, 768, async (page, errors) => {
    await page.goto(BASE + '/market-report/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const names = await page.evaluate(() => {
      const shell = document.querySelector('.prime-app-shell');
      const banner = document.querySelector('.consent-banner');
      const input = document.querySelector('input[name="firstName"]');
      const label = document.querySelector('label[for="mr-fname"]');
      if (!shell || !banner || !input || !label) return null;
      const shellBottom = shell.getBoundingClientRect().bottom;
      const bannerTop = banner.getBoundingClientRect().top;
      const inputBox = input.getBoundingClientRect();
      const labelBox = label.getBoundingClientRect();
      return {
        shellBottom,
        bannerTop,
        labelTop: labelBox.top,
        labelBottom: labelBox.bottom,
        inputTop: inputBox.top,
        inputBottom: inputBox.bottom,
      };
    });
    if (!names) throw new Error('market report name fields are missing at 768px');
    const labelVisible = names.labelTop < names.shellBottom - 1;
    const inputVisible = names.inputTop < names.shellBottom - 1;
    if (labelVisible && names.labelBottom > names.shellBottom + 1) throw new Error('market report first name label is clipped at 768px');
    if (labelVisible && !inputVisible) throw new Error('market report first name label is stranded above the cookie bar at 768px');
    if (inputVisible && (names.inputBottom > names.shellBottom + 1 || names.bannerTop - names.inputBottom < 16)) {
      throw new Error('market report first name field is within 16px of the cookie bar at 768px');
    }
    if (errors.length) throw new Error('market report 768 name fold console error: ' + errors[0]);
  }, 1024);

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    for (const route of ['/market-report/', '/market-report/thanks/', '/insiders/hand-raise/']) {
      await withPage(browser, viewport.width, async (page, errors) => {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        await settle(page);
        const initial = await campaignClearance(page);
        const label = route + ' at ' + viewport.width + 'x' + viewport.height;
        if (initial.missing) throw new Error(label + ' is missing the cookie bar or shell');
        if (initial.shellBottom > initial.bannerTop - 15) throw new Error(label + ' does not reserve space above the cookie bar');
        if (initial.problems.length) throw new Error(label + ' interactive control is within 16px of the cookie bar: ' + initial.problems[0]);
        if (viewport.width <= 390 && initial.bannerHeight > 60) throw new Error(label + ' cookie bar is taller than the compact phone bar');
        await page.evaluate(() => { document.querySelector('.prime-app-shell').scrollTop = 99999; });
        await page.waitForTimeout(200);
        const end = await campaignClearance(page);
        if (end.problems.length) throw new Error(label + ' scrolled control is within 16px of the cookie bar: ' + end.problems[0]);
        if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
      }, viewport.height);
    }
  }

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/market-report/thanks/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const pad = await page.locator('.mr-thanks-card').evaluate(node => parseFloat(getComputedStyle(node).paddingTop));
    if (pad < 22) throw new Error('thanks card padding is too tight at 390px: ' + pad);
    if (errors.length) throw new Error('thanks spacing console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.locator('.footer-insiders button[type="submit"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const footer = await page.evaluate(() => {
      const bar = document.querySelector('.context-bar');
      const banner = document.querySelector('.consent-banner');
      const limit = Math.min(bar.getBoundingClientRect().top, banner.getBoundingClientRect().top);
      const join = document.querySelector('.footer-insiders button[type="submit"]').getBoundingClientRect();
      const read = [...document.querySelectorAll('.site-footer .footer-fold > summary')].find(node => node.textContent.trim() === 'Read');
      const readBox = read ? read.getBoundingClientRect() : null;
      return {
        joinClear: limit - join.bottom,
        readClear: readBox ? limit - readBox.bottom : null,
        readVisible: readBox ? readBox.top < document.querySelector('.prime-app-shell').getBoundingClientRect().bottom : false,
      };
    });
    if (footer.joinClear < 16) throw new Error('footer signup Join is within 16px of docked chrome at 390px');
    if (footer.readVisible && footer.readClear < 16) throw new Error('footer Read heading is within 16px of docked chrome at 390px');
    if (errors.length) throw new Error('footer signup clearance console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/home-valuation/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const lede = await page.evaluate(() => {
      const hero = document.querySelector('.valuation-hero');
      const line = [...document.querySelectorAll('.valuation-lede')].pop();
      if (!hero || !line) return null;
      return { heroBottom: hero.getBoundingClientRect().bottom, lineBottom: line.getBoundingClientRect().bottom, text: line.textContent.trim() };
    });
    if (!lede || !/no obligation/.test(lede.text)) throw new Error('valuation phone hero is missing the obligation line');
    if (lede.lineBottom > lede.heroBottom + 0.5) throw new Error('valuation phone hero clips the obligation line');
    if (errors.length) throw new Error('valuation hero console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/sold/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const card = await page.evaluate(() => {
      const node = document.querySelector('.sold-preview-card');
      const shell = document.querySelector('.prime-app-shell');
      if (!node || !shell) return null;
      return { bottom: node.getBoundingClientRect().bottom, shell: shell.getBoundingClientRect().bottom };
    });
    if (!card) throw new Error('sold preview card is missing at 390px');
    if (card.bottom > card.shell - 8) throw new Error('sold preview card is sliced by docked chrome at 390px');
    if (errors.length) throw new Error('sold preview console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 390, async (page, errors) => {
    await page.goto(BASE + '/home-valuation/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const next = await page.evaluate(() => {
      const button = document.querySelector('.valuation-main button[type="submit"]');
      const shell = document.querySelector('.prime-app-shell');
      if (!button || !shell) return null;
      return { bottom: button.getBoundingClientRect().bottom, shell: shell.getBoundingClientRect().bottom, height: button.getBoundingClientRect().height };
    });
    if (!next) throw new Error('valuation next button is missing at 390px');
    if (next.height < 44) throw new Error('valuation next button tap target is under 44px at 390px');
    if (next.bottom > next.shell - 12) throw new Error('valuation next button is sliced by docked chrome at 390px');
    if (errors.length) throw new Error('valuation next button console error: ' + errors[0]);
  }, 844);

  await withPage(browser, 1440, async (page, errors) => {
    await page.goto(BASE + '/market-report/thanks/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const sliced = await page.evaluate(() => {
      const shell = document.querySelector('.prime-app-shell');
      const limit = shell.getBoundingClientRect().bottom;
      return [...document.querySelectorAll('.site-footer a')].flatMap(node => {
        const rect = node.getBoundingClientRect();
        if (rect.top < limit - 1 && rect.bottom > limit + 0.5) return [node.textContent.trim()];
        return [];
      });
    });
    if (sliced.length) throw new Error('thanks footer link is sliced by docked chrome at 1440px: ' + sliced[0]);
    if (errors.length) throw new Error('thanks footer console error: ' + errors[0]);
  }, 900);
}

async function assertWave15(browser) {
  const tags = [
    'PI Region: Southwestern Ontario',
    'PI Region: Other Ontario',
    'PI Region: Elsewhere in Canada',
    'PI Watch: Homes',
    'PI Watch: Luxury',
    'PI Watch: Farms and Land',
    'PI Watch: Commercial',
    'PI Watch: Investment and Multi-family',
    'PI Source: Meta Ad Broad',
    'PI Source: Meta Ad Farms',
    'PI Source: Meta Ad Invest',
    'PI Source: Website Footer',
  ];
  const copy = fs.readFileSync(path.join(ROOT, 'lib', 'insiders-copy.mjs'), 'utf8');
  for (const tag of tags) {
    if (!copy.includes("'" + tag + "'")) throw new Error('insiders tag whitelist is missing ' + tag);
  }

  const pdf = await fetch(BASE + '/market-report/latest.pdf');
  if (pdf.status !== 200) throw new Error('market report PDF returned ' + pdf.status);
  const pdfType = pdf.headers.get('content-type') || '';
  if (!pdfType.includes('pdf')) throw new Error('market report PDF content type is ' + pdfType);
  const pdfRobots = pdf.headers.get('x-robots-tag') || '';
  if (!/noindex/i.test(pdfRobots)) throw new Error('market report PDF is missing noindex');

  const thanksHead = await fetch(BASE + '/market-report/thanks/');
  if (thanksHead.status !== 200) throw new Error('market report thanks returned ' + thanksHead.status);
  const thanksHtml = await thanksHead.text();
  if (!/noindex/i.test(thanksHtml)) throw new Error('market report thanks is missing noindex');
  if (!thanksHtml.includes('/market-report/latest.pdf')) throw new Error('market report thanks is missing the PDF download');
  if (!thanksHtml.includes('Your report is ready')) throw new Error('market report thanks is missing the ready headline');
  if (!thanksHtml.includes('We also emailed you a copy. Watch for PRIME Insiders in your inbox.')) throw new Error('market report thanks is missing the emailed copy line');
  if (/confirm your address|One step left|Check your inbox/.test(thanksHtml)) throw new Error('market report thanks still promises a confirmation step');

  const reportHead = await fetch(BASE + '/market-report/');
  if (reportHead.status !== 200) throw new Error('market report returned ' + reportHead.status);
  const reportHtml = await reportHead.text();
  const office = '302-200 Villagewalk Boulevard, London, ON N5X 0A6';
  const phone = '519-473-9992';
  if (!reportHtml.includes(office) || !reportHtml.includes(phone)) throw new Error('market report is missing the exact office NAP');
  const bannedNap = [['N6G', ' 0W8'].join(''), ['Suite', ' 302'].join(''), ['Villagewalk', ' Blvd'].join(''), ['519', ' 473 9992'].join(''), ['519', '.473.9992'].join(''), ['519', '.473.992'].join('')];
  if (bannedNap.some(item => reportHtml.includes(item))) throw new Error('market report still shows a nonstandard office NAP');
  const tracked = (await import('node:child_process')).execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
  const skipNap = /\.(png|jpe?g|webp|gif|pdf|woff2?|ico|pmtiles|otf|ttf|zip)$/i;
  for (const rel of tracked) {
    if (skipNap.test(rel)) continue;
    let text = '';
    try { text = fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch { continue; }
    if (bannedNap.some(item => text.includes(item))) throw new Error(rel + ' still contains a nonstandard office NAP or phone');
    if (text.includes('200 Villagewalk') && !text.includes(office) && !text.includes('302-200 Villagewalk Boulevard')) {
      throw new Error(rel + ' uses an office street line without the unit prefix');
    }
  }

  const handHead = await fetch(BASE + '/insiders/hand-raise/');
  const handHtml = await handHead.text();
  if (!handHtml.includes(office) || !handHtml.includes(phone)) throw new Error('hand raise page is missing the exact office NAP');
  if (bannedNap.some(item => handHtml.includes(item))) throw new Error('hand raise page still shows a nonstandard office NAP');

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    await withPage(browser, viewport.width, async (page, errors) => {
      await page.route('https://connect.facebook.net/**', route => route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: 'window.__primeFbqCalls=window.__primeFbqCalls||[];var queued=(window.fbq&&window.fbq.queue)||[];window.fbq=function(){window.__primeFbqCalls.push([].slice.call(arguments));};queued.forEach(function(args){window.fbq.apply(null,args);});',
      }));
      const response = await page.goto(BASE + '/market-report/?utm_content=broad', { waitUntil: 'domcontentloaded' });
      if (!response || response.status() >= 400) throw new Error('market report returned ' + (response && response.status()));
      await settle(page);
      const layout = await page.evaluate(() => {
        const consent = document.querySelector('.mr-card input[name="consent"]');
        const banner = document.querySelector('.consent-banner');
        const h1 = document.querySelector('.market-report h1');
        const first = h1?.querySelector('.mr-h1-line');
        const second = h1 ? [...h1.querySelectorAll('span')].find(node => /or Wait/.test(node.textContent || '')) : null;
        const cover = document.querySelector('.mr-hero-cover img');
        const form = document.querySelector('.mr-card');
        const visible = node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden';
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          consentChecked: consent ? consent.checked : null,
          title: h1?.textContent || '',
          firstTop: first ? first.getBoundingClientRect().top : null,
          secondTop: second ? second.getBoundingClientRect().top : null,
          secondLines: second ? second.getClientRects().length : 0,
          cover: cover ? { w: cover.getBoundingClientRect().width, h: cover.getBoundingClientRect().height, alt: cover.getAttribute('alt') || '' } : null,
          formTop: form ? form.getBoundingClientRect().top : null,
          header: Boolean(document.querySelector('.prime-nav')),
          sticky: visible(document.querySelector('.context-bar')) || visible(document.querySelector('.proto-mobile-bar')),
          footerSignup: Boolean(document.querySelector('.footer-insiders')),
          banner: banner ? banner.getBoundingClientRect() : null,
        };
      });
      const label = 'market report at ' + viewport.width + 'x' + viewport.height;
      if (layout.scrollWidth > layout.innerWidth) throw new Error(label + ' overflowed: ' + layout.scrollWidth + ' > ' + layout.innerWidth);
      if (!/Buy, Sell/.test(layout.title) || !/or Wait/.test(layout.title)) throw new Error(label + ' is missing the offer heading');
      if (layout.consentChecked !== false) throw new Error('market report consent is checked by default');
      if (!layout.cover || layout.cover.w < 80 || layout.cover.h < 80) throw new Error(label + ' is missing the report cover');
      if (!/Cover of Buy, Sell or Wait/.test(layout.cover.alt)) throw new Error(label + ' cover is missing alt text');
      if (viewport.width <= 390 && layout.cover.w > 160) throw new Error(label + ' cover is too large for the phone hero');
      if (viewport.width <= 390 && layout.formTop > 780) throw new Error(label + ' form was pushed too far down');
      if (viewport.width >= 768 && (layout.firstTop == null || layout.secondTop == null || layout.secondTop < layout.firstTop + 8)) {
        throw new Error(label + ' headline is not on a deliberate two-line break');
      }
      if (layout.secondLines !== 1) throw new Error(label + ' orphaned the Wait headline');
      if (!layout.header) throw new Error(label + ' is missing the header');
      if (layout.sticky) throw new Error(label + ' still shows the mobile sticky bar');
      if (layout.footerSignup) throw new Error(label + ' still shows the footer Insiders signup');
      if (viewport.width <= 768) {
        const shellClear = await page.evaluate(() => {
          const shell = document.querySelector('.campaign-page');
          const banner = document.querySelector('.consent-banner');
          if (!shell || !banner) return false;
          return shell.getBoundingClientRect().bottom <= banner.getBoundingClientRect().top + 1;
        });
        if (!shellClear) throw new Error(label + ' still reserves space for the hidden sticky bar');
      }
      if (viewport.width >= 1440) {
        const fineBox = await page.locator('.mr-fine').boundingBox();
        const bannerBox = await page.locator('.consent-banner').boundingBox();
        if (!fineBox || !bannerBox || fineBox.y + fineBox.height > bannerBox.y - 2) {
          throw new Error(label + ' fine print sits under the cookie bar');
        }
      }
      await page.locator('.mr-card button[type="submit"]').click();
      const errorsText = await page.locator('.mr-card .mr-error').allTextContents();
      if (!errorsText.some(text => /where you are looking/.test(text))) throw new Error(label + ' did not require a region');
      if (!errorsText.some(text => /at least one/.test(text))) throw new Error(label + ' did not require a watch choice');
      if (!errorsText.some(text => /first name/.test(text))) throw new Error(label + ' did not require a first name');
      if (!errorsText.some(text => /email/.test(text))) throw new Error(label + ' did not require an email');
      if (!errorsText.some(text => /agree/.test(text))) throw new Error(label + ' did not require consent');
      const alert = await page.locator('.mr-card [role="alert"]').count();
      if (!alert) throw new Error(label + ' validation is not announced');
      await page.locator('.mr-card button[type="submit"]').scrollIntoViewIfNeeded();
      const covered = await page.evaluate(() => {
        const button = document.querySelector('.mr-card button[type="submit"]');
        const banner = document.querySelector('.consent-banner');
        if (!button || !banner) return false;
        const a = button.getBoundingClientRect();
        const b = banner.getBoundingClientRect();
        return a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left && a.left < b.right;
      });
      if (covered) throw new Error(label + ' submit is hidden by the cookie bar');
      await page.locator('.mr-fine').scrollIntoViewIfNeeded();
      const fineCovered = await page.evaluate(() => {
        const fine = document.querySelector('.mr-fine');
        const bars = ['.consent-banner', '.context-bar', '.proto-mobile-bar'].map(sel => document.querySelector(sel)).filter(node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden');
        if (!fine) return true;
        const a = fine.getBoundingClientRect();
        return bars.some(bar => {
          const b = bar.getBoundingClientRect();
          return a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left && a.left < b.right;
        });
      });
      if (fineCovered) throw new Error(label + ' fine print is hidden by docked chrome');
      const errorCovered = await page.evaluate(() => {
        const alerts = [...document.querySelectorAll('.mr-card .mr-error')];
        const bars = ['.consent-banner', '.context-bar', '.proto-mobile-bar'].map(sel => document.querySelector(sel)).filter(node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden');
        return alerts.some(alert => {
          const a = alert.getBoundingClientRect();
          return bars.some(bar => {
            const b = bar.getBoundingClientRect();
            return a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left && a.left < b.right;
          });
        });
      });
      if (errorCovered) throw new Error(label + ' error state is hidden by docked chrome');
      if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/insiders/hand-raise/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const hand = await page.evaluate(() => {
        const visible = node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden';
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          title: document.querySelector('.hand-raise-form h1')?.textContent || '',
          office: document.querySelector('.hand-raise-office')?.textContent || '',
          header: Boolean(document.querySelector('.prime-nav')),
          sticky: visible(document.querySelector('.context-bar')) || visible(document.querySelector('.proto-mobile-bar')),
          footerSignup: Boolean(document.querySelector('.footer-insiders')),
        };
      });
      if (hand.scrollWidth > hand.innerWidth) throw new Error('hand raise overflowed at ' + viewport.width);
      if (!/next move/i.test(hand.title)) throw new Error('hand raise page is missing its heading at ' + viewport.width);
      if (!hand.office.includes('302-200 Villagewalk Boulevard, London, ON N5X 0A6') || !hand.office.includes('519-473-9992')) {
        throw new Error('hand raise office line is not the exact NAP at ' + viewport.width);
      }
      if (!hand.header) throw new Error('hand raise is missing the header at ' + viewport.width);
      if (hand.sticky) throw new Error('hand raise still shows the mobile sticky bar at ' + viewport.width);
      if (hand.footerSignup) throw new Error('hand raise still shows the footer Insiders signup at ' + viewport.width);
      await page.locator('.hand-raise-form button[type="submit"]').click();
      const handErrors = await page.locator('.hand-raise-form .mr-error').count();
      if (!handErrors) throw new Error('hand raise error state is missing at ' + viewport.width);
      await page.locator('.hand-raise-form input[name="phone"]').scrollIntoViewIfNeeded();
      const phoneCovered = await page.evaluate(() => {
        const phone = document.querySelector('.hand-raise-form input[name="phone"]');
        const bars = ['.consent-banner', '.context-bar', '.proto-mobile-bar'].map(sel => document.querySelector(sel)).filter(node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden');
        if (!phone) return true;
        const a = phone.getBoundingClientRect();
        return bars.some(bar => {
          const b = bar.getBoundingClientRect();
          return a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left && a.left < b.right;
        });
      });
      if (phoneCovered) throw new Error('hand raise phone field is hidden by docked chrome at ' + viewport.width);
      await page.locator('.hand-raise-office').scrollIntoViewIfNeeded();
      const handCovered = await page.evaluate(() => {
        const office = document.querySelector('.hand-raise-office');
        const bars = ['.consent-banner', '.context-bar', '.proto-mobile-bar'].map(sel => document.querySelector(sel)).filter(node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden');
        if (!office) return true;
        const a = office.getBoundingClientRect();
        return bars.some(bar => {
          const b = bar.getBoundingClientRect();
          return a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left && a.left < b.right;
        });
      });
      if (handCovered) throw new Error('hand raise office line is hidden by docked chrome at ' + viewport.width);
      if (errors.length) throw new Error('hand raise console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/market-report/thanks/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      const thanks = await page.evaluate(() => {
        const visible = node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden';
        const download = document.querySelector('.mr-download');
        const copy = document.querySelector('.mr-thanks-card')?.innerText || '';
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          download: download?.getAttribute('href') || '',
          downloadTop: download ? download.getBoundingClientRect().top : null,
          heading: document.querySelector('.mr-thanks-card h1')?.textContent || '',
          copy,
          header: Boolean(document.querySelector('.prime-nav')),
          sticky: visible(document.querySelector('.context-bar')) || visible(document.querySelector('.proto-mobile-bar')),
          footerSignup: Boolean(document.querySelector('.footer-insiders')),
        };
      });
      if (thanks.scrollWidth > thanks.innerWidth) throw new Error('thanks page overflowed at ' + viewport.width);
      if (thanks.download !== '/market-report/latest.pdf') throw new Error('thanks page download link is wrong');
      if (thanks.heading !== 'Your report is ready') throw new Error('thanks page headline is wrong at ' + viewport.width);
      if (!thanks.copy.includes('We also emailed you a copy. Watch for PRIME Insiders in your inbox.')) throw new Error('thanks page is missing the emailed copy line');
      if (/confirm your address|One step left|Check your inbox/.test(thanks.copy)) throw new Error('thanks page still promises a confirmation step');
      const emailTop = await page.locator('.mr-thanks-card p', { hasText: 'We also emailed you a copy' }).evaluate(node => node.getBoundingClientRect().top);
      if (thanks.downloadTop == null || emailTop < thanks.downloadTop) throw new Error('thanks download is not above the email copy');
      if (!thanks.header) throw new Error('thanks page is missing the header at ' + viewport.width);
      if (thanks.sticky) throw new Error('thanks page still shows the mobile sticky bar at ' + viewport.width);
      if (thanks.footerSignup) throw new Error('thanks page still shows the footer Insiders signup at ' + viewport.width);
      if (viewport.width <= 390) {
        const initialHeading = await page.evaluate(() => {
          const heading = document.querySelector('.site-footer .footer-fold > summary, .site-footer .footer-heading');
          const banner = document.querySelector('.consent-banner');
          const shell = document.querySelector('.campaign-page');
          if (!heading || !banner || !shell) return { missing: true };
          const a = heading.getBoundingClientRect();
          const b = banner.getBoundingClientRect();
          const s = shell.getBoundingClientRect();
          const visible = a.bottom > s.top + 1 && a.top < s.bottom - 1;
          return { missing: false, visible, clear: a.bottom <= b.top - 2 && a.bottom <= s.bottom - 2, bottom: a.bottom, bannerTop: b.top, shellBottom: s.bottom };
        });
        if (initialHeading.missing) throw new Error('thanks footer heading is missing at ' + viewport.width);
        if (initialHeading.visible && !initialHeading.clear) throw new Error('thanks footer heading sits under docked chrome at ' + viewport.width);
        const coveredFold = await page.evaluate(() => {
          const banner = document.querySelector('.consent-banner');
          const shell = document.querySelector('.campaign-page');
          if (!banner || !shell) return true;
          const b = banner.getBoundingClientRect();
          const s = shell.getBoundingClientRect();
          return [...document.querySelectorAll('.site-footer .footer-fold > summary, .site-footer .footer-heading')].some(heading => {
            const a = heading.getBoundingClientRect();
            const visible = a.bottom > s.top + 1 && a.top < Math.min(s.bottom, b.top) - 1;
            return visible && (a.bottom > b.top - 2 || a.bottom > s.bottom - 2);
          });
        });
        if (coveredFold) throw new Error('thanks footer heading sits under docked chrome at ' + viewport.width);
      }
      await page.locator('.site-footer .footer-heading, .site-footer .footer-fold > summary').first().scrollIntoViewIfNeeded();
      const footerCovered = await page.evaluate(() => {
        const heading = document.querySelector('.site-footer .footer-fold > summary, .site-footer .footer-heading');
        const bars = ['.consent-banner', '.context-bar', '.proto-mobile-bar'].map(sel => document.querySelector(sel)).filter(node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden');
        if (!heading) return true;
        const a = heading.getBoundingClientRect();
        return bars.some(bar => {
          const b = bar.getBoundingClientRect();
          return a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left && a.left < b.right;
        });
      });
      if (footerCovered) throw new Error('thanks footer heading is hidden by docked chrome at ' + viewport.width);
      if (errors.length) throw new Error('thanks page console error: ' + errors[0]);
    }, viewport.height);

    await withPage(browser, viewport.width, async (page, errors) => {
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await settle(page);
      await page.locator('.footer-insiders').scrollIntoViewIfNeeded();
      const footer = await page.evaluate(() => {
        const form = document.querySelector('.footer-insiders');
        const consent = document.querySelector('.footer-insiders input[name="consent"]');
        const button = document.querySelector('.footer-insiders button[type="submit"]');
        const logo = document.querySelector('.site-footer img.footer-logo');
        const banner = document.querySelector('.consent-banner');
        const bars = ['.consent-banner', '.context-bar', '.proto-mobile-bar'].map(sel => document.querySelector(sel)).filter(node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden');
        const box = button ? button.getBoundingClientRect() : null;
        const hit = box && bars.some(bar => {
          const b = bar.getBoundingClientRect();
          return box.bottom > b.top + 1 && box.top < b.bottom - 1 && box.right > b.left && box.left < b.right;
        });
        return {
          present: Boolean(form),
          consentChecked: consent ? consent.checked : null,
          consentAbove: Boolean(consent && button && consent.getBoundingClientRect().bottom <= button.getBoundingClientRect().top + 1),
          logo: logo ? { w: logo.getBoundingClientRect().width, h: logo.getBoundingClientRect().height, src: logo.getAttribute('src') || '' } : null,
          hit: Boolean(hit),
          banner: Boolean(banner),
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });
      if (!footer.present) throw new Error('footer signup missing at ' + viewport.width);
      if (footer.consentChecked !== false) throw new Error('footer signup consent is checked by default');
      if (!footer.consentAbove) throw new Error('footer signup consent is not above the Join button at ' + viewport.width);
      if (!footer.logo || footer.logo.w < 90 || footer.logo.h < 28 || !/prime-logo-navy/.test(footer.logo.src)) {
        throw new Error('footer logo is still the tiny mark at ' + viewport.width);
      }
      if (footer.hit) throw new Error('footer signup is hidden by the cookie bar or sticky bar at ' + viewport.width);
      if (viewport.width <= 390) {
        const napAtSignup = await page.evaluate(() => {
          const blurb = document.querySelector('.footer-blurb');
          const bars = ['.consent-banner', '.context-bar', '.proto-mobile-bar'].map(sel => document.querySelector(sel)).filter(node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden');
          if (!blurb) return true;
          const a = blurb.getBoundingClientRect();
          return bars.some(bar => {
            const b = bar.getBoundingClientRect();
            return a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left && a.left < b.right;
          });
        });
        if (napAtSignup) throw new Error('footer office line sits under docked chrome beside the signup at ' + viewport.width);
      }
      if (footer.scrollWidth > footer.innerWidth) throw new Error('footer signup overflowed at ' + viewport.width);
      await page.locator('.footer-blurb').scrollIntoViewIfNeeded();
      const napCovered = await page.evaluate(() => {
        const blurb = document.querySelector('.footer-blurb');
        const bars = ['.consent-banner', '.context-bar', '.proto-mobile-bar'].map(sel => document.querySelector(sel)).filter(node => node && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden');
        if (!blurb) return true;
        const a = blurb.getBoundingClientRect();
        return bars.some(bar => {
          const b = bar.getBoundingClientRect();
          return a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left && a.left < b.right;
        });
      });
      if (napCovered) throw new Error('footer office line is hidden by docked chrome at ' + viewport.width);
      if (errors.length) throw new Error('footer signup console error: ' + errors[0]);
    }, viewport.height);
  }

  await withPage(browser, 390, async (page, errors) => {
    await page.route('https://connect.facebook.net/**', route => route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: 'window.__primeFbqCalls=window.__primeFbqCalls||[];var queued=(window.fbq&&window.fbq.queue)||[];window.fbq=function(){window.__primeFbqCalls.push([].slice.call(arguments));};queued.forEach(function(args){window.fbq.apply(null,args);});',
    }));
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const accept = page.locator('.consent-banner button', { hasText: 'Accept' });
    if (await accept.count()) await accept.click();
    await page.waitForTimeout(800);
    const home = await page.evaluate(() => ({
      inits: window.__primeMetaPixelInits || 0,
      calls: window.__primeFbqCalls || [],
      scripts: document.querySelectorAll('script[data-prime-meta-pixel]').length,
    }));
    if (home.scripts > 1) throw new Error('meta pixel script was added more than once');
    if (home.inits !== 1) throw new Error('meta pixel init count is ' + home.inits);
    if (home.calls.some(call => call[0] === 'track' && call[1] === 'Lead')) throw new Error('Lead fired outside the thanks page');

    await page.goto(BASE + '/market-report/', { waitUntil: 'domcontentloaded' });
    await settle(page);
    const report = await page.evaluate(() => ({
      inits: window.__primeMetaPixelInits || 0,
      calls: window.__primeFbqCalls || [],
    }));
    if (report.inits !== 1) throw new Error('meta pixel init count on the report page is ' + report.inits);
    if (report.calls.some(call => call[0] === 'track' && call[1] === 'Lead')) throw new Error('Lead fired outside the thanks page');

    await page.goto(BASE + '/market-report/thanks/?event_id=wave15lead', { waitUntil: 'domcontentloaded' });
    await settle(page);
    await page.waitForTimeout(1200);
    const thanks = await page.evaluate(() => ({
      inits: window.__primeMetaPixelInits || 0,
      calls: window.__primeFbqCalls || [],
    }));
    if (thanks.inits !== 1) throw new Error('meta pixel init count on the thanks page is ' + thanks.inits);
    const leads = thanks.calls.filter(call => call[0] === 'track' && call[1] === 'Lead');
    if (leads.length !== 1) throw new Error('thanks page Lead count is ' + leads.length);
    if (!leads[0][3] || leads[0][3].eventID !== 'wave15lead') throw new Error('thanks page Lead is missing the form event id');
    if (errors.length) throw new Error('wave 15 pixel console error: ' + errors[0]);
  }, 844);
}

async function main() {
  await run(process.execPath, ['--test', 'tests/r54-preflight.test.mjs', 'tests/r55-card-attribution.test.mjs', 'tests/r57-lead-delivery.test.mjs']);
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
    PRIME_SYNTHETIC_LISTING: '1',
    NEXT_PUBLIC_META_PIXEL_ID: '733174257081095',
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
      await assertWave2Search(browser);
      await assertAreaMap(browser);
      await withPage(browser, 1280, async (page, errors) => {
        await assertSearchFlows(page);
        if (errors.length) throw new Error('listings search flow console error: ' + errors[0]);
      });
      await withPage(browser, 390, async (page, errors) => {
        await assertMapSearchEntryLinks(page);
        if (errors.length) throw new Error('map search entry links console error: ' + errors[0]);
      }, 844);
      for (const viewport of [{ width: 390, height: 844 }, { width: 900, height: 1024 }, { width: 1280, height: 800 }]) {
        for (const entry of ['/listings/?view=map', '/map-search/']) {
          await withPage(browser, viewport.width, async (page, errors) => {
            await assertMapSearch(page, errors, viewport, entry);
          }, viewport.height);
        }
      }
      await withPage(browser, 390, async (page, errors) => {
        await page.goto(BASE + '/listings/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        await page.locator('button.menu-toggle').click();
        const menuHref = await page.locator('.nav-links.open a', { hasText: 'Map Search' }).getAttribute('href');
        if (!menuHref || !menuHref.includes('view=map')) throw new Error('mobile menu Map Search does not open the listings map');
        await page.locator('.nav-links.open a', { hasText: 'Map Search' }).click();
        await page.waitForURL(/view=map/);
        await assertMapSearch(page, errors, { width: 390, height: 844 }, '/listings/?view=map');
      }, 844);
      await withPage(browser, 1280, async (page, errors) => {
        await page.goto(BASE + '/sellers/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        const seller = await page.evaluate(() => {
          const form = document.querySelector('#seller-value, .seller-value-lead, .valuation-steps');
          const footer = document.querySelector('.site-footer, footer');
          const address = document.querySelector('input[name="address"]');
          return {
            form: form ? form.textContent || '' : '',
            footer: footer ? footer.textContent || '' : '',
            placeholder: address ? address.getAttribute('placeholder') || '' : '',
          };
        });
        if (!seller.form) throw new Error('sellers valuation form section missing');
        if (/Villagewalk/.test(seller.form)) throw new Error('sellers valuation form still shows the London office address');
        if (/123 Main Street, London, ON/.test(seller.placeholder) || /123 Main Street, London, ON/.test(seller.form)) {
          throw new Error('sellers valuation form still uses the London-only address placeholder');
        }
        if (seller.placeholder !== 'Street address, town or city') throw new Error('sellers address placeholder was not updated');
        if (!/Villagewalk/.test(seller.footer)) throw new Error('footer is missing the brokerage office address');
        if (errors.length) throw new Error('sellers page console error: ' + errors[0]);
      });
      for (const width of [1280, 1440]) {
        await withPage(browser, width, async (page, errors) => {
          await page.goto(BASE + '/sellers/', { waitUntil: 'domcontentloaded' });
          await settle(page);
          const fold = await page.evaluate(() => {
            const field = document.querySelector('input[name="address"]');
            const rect = field ? field.getBoundingClientRect() : null;
            return { top: rect ? rect.top : null, bottom: rect ? rect.bottom : null, height: window.innerHeight };
          });
          if (fold.top == null || fold.top > fold.height - 24 || fold.bottom < 0) {
            throw new Error('sellers Step 1 is not visible above the fold at ' + width + 'px');
          }
          if (errors.length) throw new Error('sellers fold console error: ' + errors[0]);
        });
      }
      await withPage(browser, 390, async (page, errors) => {
        await page.goto(BASE + '/sellers/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        const fold = await page.evaluate(() => {
          const field = document.querySelector('input[name="address"]');
          return { top: field ? field.getBoundingClientRect().top : null };
        });
        if (fold.top == null || fold.top > 620) throw new Error('sellers Step 1 is still too far down the mobile page');
        if (errors.length) throw new Error('sellers mobile fold console error: ' + errors[0]);
      });
      for (const width of [390, 1280]) {
        await withPage(browser, width, async (page, errors) => {
          await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
          await settle(page);
          const banner = await page.evaluate(() => {
            const node = document.querySelector('.consent-banner');
            const hero = document.querySelector('.hc-hero, main');
            const rect = node ? node.getBoundingClientRect() : null;
            const heroRect = hero ? hero.getBoundingClientRect() : null;
            return {
              present: !!node,
              position: node ? getComputedStyle(node).position : '',
              top: rect ? rect.top : null,
              height: rect ? rect.height : null,
              heroTop: heroRect ? heroRect.top : null,
              viewport: window.innerHeight,
            };
          });
          if (!banner.present) throw new Error('cookie banner missing at ' + width + 'px');
          if (banner.position !== 'fixed') throw new Error('cookie banner is not pinned at the bottom');
          if (banner.top == null || banner.top < banner.viewport * 0.55) throw new Error('cookie banner is still pushing the top of the page down');
          if (banner.height != null && banner.height > 88) throw new Error('cookie banner is taller than a slim bar');
          if (banner.heroTop != null && banner.heroTop > 180) throw new Error('cookie banner is pushing the hero down');
          if (errors.length) throw new Error('cookie banner console error: ' + errors[0]);
        });
      }
      await assertConsentGeometry(browser);
      await withPage(browser, 390, async (page, errors) => {
        const response = await page.goto(BASE + '/find-an-agent/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        if (!response || response.status() >= 400) throw new Error('find-an-agent redirect failed');
        if (!page.url().includes('/our-team/')) throw new Error('find-an-agent did not permanently land on /our-team/');
        if (errors.length) throw new Error('find-an-agent console error: ' + errors[0]);
      });
      await withPage(browser, 1280, async (page, errors) => {
        await page.goto(BASE + '/our-team/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        const team = await page.evaluate(() => {
          const cards = [...document.querySelectorAll('.agent-card')];
          const social = document.querySelectorAll('.agent-card .agent-social, .agent-card a[href*="instagram.com"], .agent-card a[href*="youtube.com"]');
          const phones = cards.map(card => card.querySelector('a[href^="tel:"]')?.getAttribute('href') || '');
          const forms = cards.map(card => Boolean(card.querySelector('form')));
          const footerSocial = document.querySelectorAll('.footer-social a[href*="instagram.com"], .footer-social a[href*="youtube.com"]');
          return {
            cards: cards.length,
            social: social.length,
            phones,
            forms,
            footerSocial: footerSocial.length,
            phoneText: document.body.innerText,
          };
        });
        if (team.cards < 1) throw new Error('our-team is missing agent cards');
        if (team.social) throw new Error('our-team agent cards still repeat corporate social links');
        if (team.phones.some(href => !href.includes('5194739992') && !href.includes('519-473-9992'))) {
          throw new Error('our-team agent cards are missing the tracked brokerage phone');
        }
        if (team.forms.some(present => !present)) throw new Error('our-team agent cards are missing an agent lead form');
        if (team.footerSocial < 2) throw new Error('footer is missing PRIME corporate social links');
        if (!team.phoneText.includes('519-473-9992')) throw new Error('our-team is missing the brokerage phone');
        if (errors.length) throw new Error('our-team console error: ' + errors[0]);
      });
      await withPage(browser, 390, async (page, errors) => {
        await page.goto(BASE + '/account/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        const signup = await page.evaluate(() => {
          const box = document.querySelector('input[name="consumerAttestation"]');
          return {
            present: Boolean(box),
            checked: box instanceof HTMLInputElement ? box.checked : true,
            required: box instanceof HTMLInputElement ? box.required : false,
            label: box ? (box.closest('label')?.textContent || '') : '',
          };
        });
        if (!signup.present) throw new Error('VOW signup is missing the consumer attestation checkbox');
        if (signup.checked) throw new Error('VOW consumer attestation is checked by default');
        if (!signup.required) throw new Error('VOW consumer attestation is not required');
        if (!/consumer looking to buy or sell real estate for personal use/i.test(signup.label)) {
          throw new Error('VOW consumer attestation copy is missing');
        }
        if (!/VOW Terms of Use/i.test(signup.label)) throw new Error('VOW attestation does not mention the Terms of Use');
        if (errors.length) throw new Error('account signup console error: ' + errors[0]);
      });
      await withPage(browser, 390, async (page, errors) => {
        await page.goto(BASE + '/our-team/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        const summary = page.locator('.agent-card .agent-ask summary').first();
        if (!(await summary.count())) throw new Error('our-team agent inquiry summary missing at 390px');
        await summary.click();
        const width = await page.evaluate(() => {
          const form = document.querySelector('.agent-card .agent-ask[open] form, .agent-card .agent-ask[open] .inquiry-form');
          const field = form ? form.querySelector('input[name="name"], input, textarea') : null;
          const card = document.querySelector('.agent-card:has(.agent-ask[open])');
          return {
            form: form ? form.getBoundingClientRect().width : 0,
            field: field ? field.getBoundingClientRect().width : 0,
            card: card ? card.getBoundingClientRect().width : 0,
            open: Boolean(document.querySelector('.agent-ask[open]')),
          };
        });
        if (!width.open) throw new Error('our-team agent inquiry did not open at 390px');
        if (width.form < 320) throw new Error('our-team expanded inquiry form is narrower than 320px at 390px');
        if (width.field < 320) throw new Error('our-team expanded inquiry field is narrower than 320px at 390px');
        if (errors.length) throw new Error('our-team form width console error: ' + errors[0]);
      }, 844);
      await withPage(browser, 390, async (page, errors) => {
        await page.goto(BASE + '/account/?mode=signin', { waitUntil: 'domcontentloaded' });
        await settle(page);
        const signin = await page.evaluate(() => {
          const heading = document.querySelector('.account-desk h1')?.textContent || '';
          const tab = document.querySelector('#account-tab-signin');
          const magic = [...document.querySelectorAll('button')].some(node => /Email me a sign-in link/.test(node.textContent || ''));
          const helper = document.body.innerText;
          return {
            heading,
            selected: tab ? tab.getAttribute('aria-selected') : '',
            magic,
            helper,
            createHeading: /Create a free account/.test(heading),
          };
        });
        if (signin.heading !== 'Sign in to your account') throw new Error('account sign-in tab heading missing for ?mode=signin');
        if (signin.selected !== 'true') throw new Error('account Sign in tab is not selected for ?mode=signin');
        if (!signin.magic) throw new Error('account sign-in tab is missing the one-time email link form');
        if (!/primebrokerage\.ca/.test(signin.helper) || !/no separate portal/i.test(signin.helper)) {
          throw new Error('account sign-in tab is missing the shared buyer, seller, and team sign-in note');
        }
        if (errors.length) throw new Error('account sign-in console error: ' + errors[0]);
      }, 844);
      await withPage(browser, 390, async (page, errors) => {
        await page.goto(BASE + '/sellers/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        await page.locator('input[name="address"]').fill('42 Main St, Bayfield, ON');
        await page.locator('select[name="assetClass"]').selectOption('cottage');
        await page.getByRole('button', { name: 'Next: where should we send it?' }).click();
        await page.locator('.valuation-steps[data-step="2"]').waitFor();
        const back = page.getByRole('button', { name: 'Back', exact: true });
        if (!(await back.count())) throw new Error('sellers Step 2 is missing the Back button');
        if (!(await page.getByRole('button', { name: 'Edit address' }).count())) throw new Error('sellers Step 2 is missing the Edit address button');
        await back.click();
        await page.locator('.valuation-steps[data-step="1"]').waitFor();
        const restored = await page.evaluate(() => ({
          address: document.querySelector('input[name="address"]')?.value || '',
          type: document.querySelector('select[name="assetClass"]')?.value || '',
        }));
        if (restored.address !== '42 Main St, Bayfield, ON') throw new Error('sellers Back did not preserve the typed address');
        if (restored.type !== 'cottage') throw new Error('sellers Back did not preserve the selected property type');
        await page.getByRole('button', { name: 'Next: where should we send it?' }).click();
        await page.locator('.valuation-steps[data-step="2"]').waitFor();
        await page.locator('input[name="timeline"][value="curious"]').check();
        await page.locator('.inquiry-form input[name="firstName"]').fill('Preview');
        await page.locator('.inquiry-form input[name="email"]').fill('preview@example.invalid');
        await page.locator('.inquiry-form input[name="phone"]').fill('abc');
        await page.locator('.inquiry-form input[name="consent"]').check();
        await page.getByRole('button', { name: 'Send me my value range' }).click();
        const phoneAlert = await page.locator('[role="alert"]').allTextContents();
        if (!phoneAlert.some(text => /10-digit phone number/.test(text))) {
          throw new Error('sellers phone validation did not reject abc');
        }
        if (await page.locator('.thank-you').count()) throw new Error('sellers accepted an invalid phone number');
        if (errors.length) throw new Error('sellers back and phone console error: ' + errors[0]);
      }, 844);
      for (const viewport of [{ width: 390, height: 844 }, { width: 900, height: 1024 }]) {
        for (const route of ['/sellers/', '/home-valuation/']) {
          await withPage(browser, viewport.width, async (page, errors) => {
            await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
            await settle(page);
            await page.locator('input[name="address"]').fill('42 Main St, Bayfield, ON');
            await page.getByRole('button', { name: 'Next: where should we send it?' }).click();
            await page.locator('.valuation-steps[data-step="2"]').waitFor();
            const phone = page.locator('input[name="phone"]');
            const notes = page.locator('textarea[name="notes"]');
            await phone.scrollIntoViewIfNeeded();
            await notes.scrollIntoViewIfNeeded();
            const clearance = await page.evaluate(() => {
              const box = node => {
                if (!node) return null;
                const rect = node.getBoundingClientRect();
                return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
              };
              const banner = document.querySelector('.consent-banner');
              return {
                banner: box(banner),
                phone: box(document.querySelector('input[name="phone"]')),
                notes: box(document.querySelector('textarea[name="notes"]')),
                padding: getComputedStyle(document.querySelector('.valuation-steps[data-step="2"]')).paddingBottom,
              };
            });
            const label = route + ' Step 2 at ' + viewport.width + 'x' + viewport.height;
            if (!clearance.banner) throw new Error(label + ' cookie banner missing');
            if (!clearance.phone || !clearance.notes) throw new Error(label + ' phone or notes field missing');
            if (boxesIntersect(clearance.phone, clearance.banner)) throw new Error(label + ' phone field is covered by the cookie banner');
            if (boxesIntersect(clearance.notes, clearance.banner)) throw new Error(label + ' notes field is covered by the cookie banner');
            if (errors.length) throw new Error(label + ' console error: ' + errors[0]);
          }, viewport.height);
        }
      }
      await assertSyntheticListingLayout(browser);
      await assertWave3(browser);
      await assertWave4(browser);
      await assertWave5(browser);
      await assertWave6(browser);
      await assertWave7(browser);
      await assertWave8(browser);
      await assertWave9(browser);
      await assertWave10(browser);
      await assertWave11(browser);
      await assertWave12(browser);
      await assertWave14(browser);
      await assertWave15(browser);
      await assertWave16(browser);
      await withPage(browser, 390, async (page, errors) => {
        await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        await page.locator('button.menu-toggle').click();
        if (!(await page.locator('.nav-links.open').count())) throw new Error('mobile menu did not open');
        await page.keyboard.press('Escape');
        if (await page.locator('.nav-links.open').count()) throw new Error('Escape did not close the mobile menu');
        if (errors.length) throw new Error('mobile menu console error: ' + errors[0]);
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
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
