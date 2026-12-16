import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {
  normalizePlace,
  placeDetails,
  proofItems,
  reviewsFallback,
  trimReviewText,
  PLACE_REVALIDATE_SECONDS,
} from '../lib/google-place.mjs';

const payload = {
  rating: 5,
  userRatingCount: 148,
  reviews: [
    { rating: 3, text: { text: 'Leave this out.' }, authorAttribution: { displayName: 'Low Score' } },
    { rating: 5, text: { text: '  Five star words.  ' }, relativePublishTimeDescription: '2 weeks ago', authorAttribution: { displayName: '  Pat Example  ', uri: 'https://www.google.com/maps/contrib/9', photoUri: 'https://lh3.googleusercontent.com/a/example' }, googleMapsUri: 'https://www.google.com/maps/reviews/1' },
    { rating: 4, text: { text: '' }, authorAttribution: { displayName: 'No Text' } },
    { rating: 4, text: { text: 'Four stars.' }, authorAttribution: { displayName: 'Sam Reviewer' } },
    { rating: 2, text: { text: 'Not shown.' }, authorAttribution: { displayName: 'Two Stars' } },
  ],
};

test('only four and five star reviews with text are shown', () => {
  const place = normalizePlace(payload);
  assert.equal(place.live, true);
  assert.equal(place.rating, '5.0');
  assert.equal(place.count, 148);
  assert.deepEqual(place.reviews.map(review => review.authorName), ['Pat Example', 'Sam Reviewer']);
  assert.equal(place.reviews[0].rating, 5);
  assert.equal(place.reviews[0].text, 'Five star words.');
  assert.equal(place.reviews[0].when, '2 weeks ago');
  assert.equal(place.reviews[0].authorUrl, 'https://www.google.com/maps/contrib/9');
  assert.equal(place.reviews[0].authorPhoto, 'https://lh3.googleusercontent.com/a/example');
  assert.equal(place.reviews[1].rating, 4);
  const original = normalizePlace({
    rating: 5,
    userRatingCount: 2,
    reviews: [{ rating: 5, originalText: { text: 'Original wording.' }, authorAttribution: { displayName: 'Pat Example' } }],
  });
  assert.equal(original.reviews[0].text, 'Original wording.');
  assert.equal(trimReviewText('x'.repeat(300)).endsWith('...'), true);
  assert.ok(trimReviewText('x'.repeat(300)).length <= 283);
});

test('a missing key or a failed Places call falls back without quotes', async () => {
  let calls = 0;
  const missing = await placeDetails({ env: {}, fetchImpl: async () => { calls += 1; return { ok: true, json: async () => payload }; } });
  assert.equal(calls, 0);
  assert.equal(missing.live, false);
  assert.deepEqual(missing.reviews, []);
  assert.equal(JSON.stringify(missing).includes('GOOGLE_PLACES'), false);
  const failed = await placeDetails({
    env: { GOOGLE_PLACES_API_KEY: 'places-test-key' },
    now: 10,
    fetchImpl: async () => ({ ok: false, json: async () => payload }),
  });
  assert.equal(failed.live, false);
  assert.deepEqual(failed.reviews, []);
  assert.equal(JSON.stringify(failed).includes('places-test-key'), false);
  const thrown = await placeDetails({
    env: { GOOGLE_PLACES_API_KEY: 'places-test-key' },
    now: 20,
    fetchImpl: async () => { throw new Error('network'); },
  });
  assert.deepEqual(thrown, reviewsFallback());
});

test('Places details uses a 24 hour cache and the review field mask only', async () => {
  let calls = 0;
  let mask = '';
  let revalidate = 0;
  const fetchImpl = async (url, init) => {
    calls += 1;
    assert.match(String(url), /https:\/\/places\.googleapis\.com\/v1\/places\/ChIJvWzs9QDyLogRB9YT58bQLWQ\?languageCode=en$/);
    mask = init.headers['X-Goog-FieldMask'];
    revalidate = init.next.revalidate;
    assert.equal(JSON.stringify(init).includes('places-test-key'), true);
    return { ok: true, json: async () => payload };
  };
  const first = await placeDetails({ env: { GOOGLE_PLACES_API_KEY: 'places-test-key' }, fetchImpl, now: 1_000 });
  const second = await placeDetails({ env: { GOOGLE_PLACES_API_KEY: 'places-test-key' }, fetchImpl, now: 1_000 + 60_000 });
  const third = await placeDetails({ env: { GOOGLE_PLACES_API_KEY: 'places-test-key' }, fetchImpl, now: 1_000 + PLACE_REVALIDATE_SECONDS * 1000 + 1 });
  assert.equal(calls, 2);
  assert.equal(mask, 'rating,userRatingCount,reviews');
  assert.equal(revalidate, 86400);
  assert.equal(first.reviews.length, 2);
  assert.equal(second.reviews.length, 2);
  assert.equal(third.live, true);
  assert.equal(JSON.stringify(first).includes('places-test-key'), false);
  const source = await fs.readFile('lib/google-place.mjs', 'utf8');
  assert.match(source, /rating,userRatingCount,reviews/);
  assert.doesNotMatch(source, /googleMapsUri'/);
});

test('badges keep the confirmed lines and show Consumer Choice without a year', async () => {
  const items = proofItems(reviewsFallback(), {});
  assert.equal(items.includes('5.0 from 140+ Google reviews'), true);
  assert.equal(items.includes('The PRIME platform since 2015'), true);
  assert.equal(items.includes('As seen on Lakefront Luxury'), true);
  assert.equal(items.includes('McGillivray Trusted Agents'), true);
  assert.equal(items.includes('London Inc. Best Places to Work, 2021'), true);
  assert.equal(items.includes('Consumer Choice Award: Commercial Brokerage of the Year'), true);
  assert.equal(items.some(item => /Consumer Choice Award: Commercial Brokerage of the Year \d{4}/.test(item)), false);
  const dated = proofItems(reviewsFallback(), { COMMERCIAL_AWARD_YEAR: '2024' });
  assert.equal(dated.includes('As seen on Lakefront Luxury'), true);
  assert.equal(dated.includes('Consumer Choice Award: Commercial Brokerage of the Year 2024'), true);
  const about = await fs.readFile('app/about/page.tsx', 'utf8');
  assert.match(about, /As seen on Lakefront Luxury/);
  assert.match(about, /McGillivray Trusted Agents/);
  assert.match(about, /London Inc\. Best Places to Work, 2021/);
  assert.match(about, /commercialAwardProof\(\)/);
});

test('marketing pages do not mount agent faces, and founders stay on about and the team page', async () => {
  const marketing = [
    'app/page.tsx',
    'app/home-valuation/page.tsx',
    'app/testimonials/page.tsx',
    'components/AreaPilot.tsx',
    'components/PlatformLanding.tsx',
    'app/sellers/page.tsx',
  ];
  for (const file of marketing) {
    const source = await fs.readFile(file, 'utf8');
    assert.doesNotMatch(source, /TeamStrip|teamSlugs|\/agents\/|jk\.png|Justin Konikow|Shannon Grogan/, file);
  }
  const about = await fs.readFile('app/about/page.tsx', 'utf8');
  const founders = await fs.readFile('components/Founders.tsx', 'utf8');
  const team = await fs.readFile('components/TeamGrid.tsx', 'utf8');
  assert.match(about, /<Founders \/>/);
  assert.match(team, /<Founders \/>/);
  assert.match(founders, /agentBySlug\('justin-konikow'\)/);
  assert.match(founders, /founders\.photo/);
  assert.doesNotMatch(founders, /\.bio|co-founder of PRIME/);
  const marquee = await fs.readFile('components/ReviewsMarquee.tsx', 'utf8');
  const block = await fs.readFile('components/ReviewsBlock.tsx', 'utf8');
  const proof = await fs.readFile('components/ProofBar.tsx', 'utf8');
  const css = await fs.readFile('app/claude.css', 'utf8');
  assert.match(marquee, /aria-hidden="true"/);
  assert.match(marquee, /Read on Google/);
  assert.match(marquee, /prefers-reduced-motion|reviews-static/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.reviews-clone \{ display: none; \}/);
  assert.match(block, /See all reviews on Google/);
  assert.match(block, /Reviews from Google/);
  assert.match(block, /5\.0 from 140\+ Google reviews/);
  assert.match(proof, /data-reviews=\{place\.live \? 'live' : 'fallback'\}/);
  assert.doesNotMatch(proof, /reviews-score/);
});
