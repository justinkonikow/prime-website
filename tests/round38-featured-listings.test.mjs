import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { activeListingQuery } from '../lib/active-listings.mjs';
import { sitemapEntries } from '../lib/seo-catalog.mjs';

function filterFor(input) {
  return activeListingQuery(input).get('$filter');
}

test('primeOnly adds the office clause and the default search stays on every brokerage', () => {
  const previous = process.env.PRIME_OFFICE_KEY;
  delete process.env.PRIME_OFFICE_KEY;
  try {
    const open = filterFor({});
    assert.doesNotMatch(open, /ListOfficeName|ListOfficeKey/);
    assert.doesNotMatch(open, /tolower\(/);

    for (const primeOnly of [true, 'true']) {
      const filter = filterFor({ primeOnly });
      assert.match(filter, /\(contains\(ListOfficeName,'PRIME REAL ESTATE'\) or contains\(ListOfficeName,'Prime Real Estate'\)\)/);
      assert.doesNotMatch(filter, /ListOfficeKey/);
      assert.doesNotMatch(filter, /tolower\(/);
    }

    process.env.PRIME_OFFICE_KEY = 'OFFICEKEY1';
    const keyed = filterFor({ primeOnly: true });
    assert.match(keyed, /ListOfficeKey eq 'OFFICEKEY1'/);
    assert.doesNotMatch(keyed, /ListOfficeName/);
    assert.doesNotMatch(keyed, /tolower\(/);
    assert.doesNotMatch(filterFor({}), /ListOfficeKey|ListOfficeName/);
  } finally {
    if (previous == null) delete process.env.PRIME_OFFICE_KEY;
    else process.env.PRIME_OFFICE_KEY = previous;
  }
});

test('featured listings page, nav, and sitemap stay on the PRIME office search', async () => {
  const page = await fs.readFile('app/featured-listings/page.tsx', 'utf8');
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const listings = await fs.readFile('app/listings/page.tsx', 'utf8');
  const api = await fs.readFile('app/api/listings/route.ts', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  assert.match(page, /PRIME Featured Listings/);
  assert.match(page, /Active residential, commercial, farm, and lease properties listed by PRIME Real Estate Brokerage/);
  assert.match(page, /primeOnly: true/);
  assert.match(page, /chosen\(query\.asset\) \|\| 'all'/);
  assert.match(page, /chosen\(query\.transaction\) \|\| 'all'/);
  assert.match(page, /ListingsBrowser/);
  assert.match(page, /Listing brokerage:|ListingsBrowser/);
  assert.match(page, /href="\/listings\/"/);
  assert.match(page, /href="\/contact\/"/);
  assert.match(page, /Our newest brokerage listings are being synced to this feed/);
  assert.match(page, /VOW_RELIABLE_NOTICE/);
  assert.doesNotMatch(page, /\u2014|\u2013/);
  assert.match(chrome, /\['\/featured-listings', 'Featured Listings'\]/);
  assert.match(chrome, /\['Featured Listings', '\/featured-listings'\]/);
  assert.match(listings, /delete initial\.primeOnly/);
  assert.match(api, /delete query\.primeOnly/);
  assert.match(home, /primeOnly: true/);
  assert.equal(sitemapEntries('listings').includes('/featured-listings/'), true);
  assert.equal(sitemapEntries('listings').includes('/listings/'), true);
});
