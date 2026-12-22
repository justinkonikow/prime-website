import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { CREDIBILITY_LOGOS } from '../lib/credibility.mjs';
import { GOOGLE_QUOTES, reviewCards } from '../lib/review-quotes.mjs';
import { normalizePlace, placeDetails, reviewsFallback } from '../lib/google-place.mjs';

const ORDER = [
  'a-and-e.svg',
  'amazon-prime-video.svg',
  'crave.png',
  'cottage-life.png',
  'citytv-plus.svg',
  'global-tv.svg',
  'lifetime.png',
  'bravo.svg',
  'rogers-tv.png',
  'london-free-press.svg',
  'business-london.png',
  'bam.webp',
  'rem-real-estate-magazine.png',
  'buzz.png',
  'sell-it.svg',
  'mcgillivray-trusted.png',
  'consumer-choice-award.png',
  'twenty-under-forty.png',
  'best-places-to-work-2021.png',
  'prime-people.jpg',
  'prime-real-estate.png',
];

test('the credibility banner uses the 21 verified logos in source order', async () => {
  assert.deepEqual(CREDIBILITY_LOGOS.map(logo => logo.file), ORDER);
  assert.deepEqual(CREDIBILITY_LOGOS.filter(logo => logo.dark).map(logo => logo.file), ['global-tv.svg', 'buzz.png', 'mcgillivray-trusted.png']);
  assert.equal(CREDIBILITY_LOGOS.find(logo => logo.file === 'best-places-to-work-2021.png').badge, true);
  for (const logo of CREDIBILITY_LOGOS) {
    const stat = await fs.stat('public/shared/assets/credibility/' + logo.file);
    assert.ok(stat.size > 500, logo.file);
  }
  const g = await fs.stat('public/shared/assets/google/google-g.svg');
  const word = await fs.stat('public/shared/assets/google/google-logo.svg');
  assert.ok(g.size > 200);
  assert.ok(word.size > 100);
  const banner = await fs.readFile('components/CredibilityBanner.tsx', 'utf8');
  const home = await fs.readFile('app/page.tsx', 'utf8');
  const chrome = await fs.readFile('components/Chrome.tsx', 'utf8');
  const css = await fs.readFile('src/responsive.css', 'utf8');
  assert.match(banner, /AS SEEN ON · AWARDS · PARTNERS/);
  assert.match(banner, /href="\/accreditations\/"/);
  assert.doesNotMatch(banner, /https?:\/\//);
  assert.match(banner, /credibility-dark-ink/);
  assert.equal(home.includes('CredibilityBanner'), true);
  assert.ok(home.indexOf('hc-hero') < home.indexOf('<CredibilityBanner />'));
  assert.equal(chrome.includes('CredibilityBanner'), false);
  assert.doesNotMatch(chrome, /site-actions/);
  assert.match(css, /credibility-loop 100s linear infinite/);
  assert.match(css, /height: 48px/);
  assert.match(css, /height: 40px/);
  assert.match(css, /min-width: 110px/);
  assert.match(css, /flex-shrink: 0/);
  assert.match(css, /brightness\(0\) saturate\(0\)/);
  assert.doesNotMatch(banner + home + chrome, /\u2014|\u2013/);
});

test('accreditations keeps the verified lines and omits an award year', async () => {
  const page = await fs.readFile('app/accreditations/page.tsx', 'utf8');
  const footer = await fs.readFile('components/Chrome.tsx', 'utf8');
  const catalog = await fs.readFile('lib/seo-catalog.mjs', 'utf8');
  assert.match(page, /Media, awards and recognition/);
  assert.match(page, /Where PRIME and its founders have been featured, recognized and connected\./);
  assert.match(page, /Justin Konikow on Lakefront Luxury\. 18 filming days\. Multiple seasons\. Multiple markets\./);
  assert.match(page, /Interviews on Rogers TV\./);
  assert.match(page, /Real estate in the headlines\./);
  assert.match(page, /Business London profile\./);
  assert.match(page, /Justin on Over Ask\./);
  assert.match(page, /PRIME · Consumer Choice Award/);
  assert.match(page, /Commercial Brokerage of the Year\./);
  assert.doesNotMatch(page, /Commercial Brokerage of the Year \d/);
  assert.match(page, /Justin and Shannon are McGillivray Trusted Agents\./);
  assert.match(page, /Talk to a specialist/);
  assert.match(page, /What&apos;s my home worth\?|What's my home worth\?/);
  assert.match(page, /rel="noopener"/);
  assert.match(footer, /Media, awards and recognition', '\/accreditations\//);
  assert.match(catalog, /\/accreditations\//);
  assert.doesNotMatch(page, /\u2014|\u2013/);
  for (const quote of GOOGLE_QUOTES) assert.equal(page.includes(quote.text), false);
});

test('review cards keep the quote text and can prepend newest live reviews', async () => {
  const curated = reviewCards([], GOOGLE_QUOTES);
  assert.equal(curated.length, 5);
  assert.equal(curated[0].text, GOOGLE_QUOTES[0].text);
  assert.equal(curated[0].rating, 5);
  const merged = reviewCards([
    { id: 'live-1', authorName: 'Pat Example', when: 'a week ago', text: 'Exact words.', rating: 5 },
    { id: 'live-2', authorName: GOOGLE_QUOTES[0].name, when: 'May 2023', text: 'Different wording.', rating: 5 },
  ], GOOGLE_QUOTES);
  assert.equal(merged[0].name, 'Pat Example');
  assert.equal(merged[0].text, 'Exact words.');
  assert.equal(merged.filter(card => card.name === GOOGLE_QUOTES[0].name).length, 1);
  assert.equal(merged.find(card => card.name === GOOGLE_QUOTES[0].name).text, 'Different wording.');
  assert.equal(merged.some(card => card.text === GOOGLE_QUOTES[1].text), true);
  const calls = [];
  const place = await placeDetails({
    env: { GOOGLE_PLACES_API_KEY: 'places-test-key' },
    now: 80_000_000_000,
    fetchImpl: async (url) => {
      calls.push(String(url));
      if (String(url).includes('reviews_sort=newest')) {
        return {
          ok: true,
          json: async () => ({ result: { reviews: [{ author_name: 'Newest Person', rating: 5, text: 'Newest words.', relative_time_description: 'a day ago', time: 1 }] } }),
        };
      }
      return { ok: true, json: async () => ({ rating: 5, userRatingCount: 142, reviews: [] }) };
    },
  });
  assert.equal(calls.length, 2);
  assert.match(calls[1], /reviews_sort=newest/);
  assert.equal(place.reviewOrder, 'newest');
  assert.equal(place.returned, 0);
  assert.equal(place.reviews[0].text, 'Newest words.');
  assert.equal(JSON.stringify(place).includes('places-test-key'), false);
  const skipped = [];
  const withText = await placeDetails({
    env: { GOOGLE_PLACES_API_KEY: 'places-test-key' },
    now: 90_000_000_000,
    fetchImpl: async (url) => {
      skipped.push(String(url));
      return { ok: true, json: async () => ({ rating: 5, userRatingCount: 3, reviews: [{ rating: 5, text: { text: 'Kept words.' }, authorAttribution: { displayName: 'Kept Name' } }] }) };
    },
  });
  assert.equal(skipped.length, 1);
  assert.equal(withText.reviews[0].text, 'Kept words.');
  assert.equal(withText.reviewOrder, '');
  const failedNewest = await placeDetails({
    env: { GOOGLE_PLACES_API_KEY: 'places-test-key' },
    now: 100_000_000_000,
    fetchImpl: async (url) => {
      if (String(url).includes('reviews_sort=newest')) throw new Error('legacy down');
      return { ok: true, json: async () => ({ rating: 5, userRatingCount: 142, reviews: [] }) };
    },
  });
  assert.equal(failedNewest.live, true);
  assert.equal(failedNewest.rating, '5.0');
  assert.deepEqual(failedNewest.reviews, []);
  assert.equal(normalizePlace({ rating: 5, userRatingCount: 1, reviews: [] }).reviewOrder, '');
  assert.equal(reviewsFallback().reviewOrder, '');
  const source = await fs.readFile('lib/google-place.mjs', 'utf8');
  assert.match(source, /reviews_sort=newest/);
  assert.doesNotMatch(source, /writeFile|appendFile/);
});
