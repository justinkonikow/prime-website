import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { GOOGLE_QUOTES } from '../lib/review-quotes.mjs';
import {
  GBP_CACHE_MS,
  GBP_DISPLAY_LIMIT,
  GBP_PAGE_LIMIT,
  cleanReviewComment,
  displayReviewCards,
  publicGoogleReviews,
  readAllLabel,
  reviewFeed,
  reviewMonthLabel,
  starRating,
} from '../lib/google-reviews.mjs';

const ENV = {
  GBP_OAUTH_CLIENT_ID: 'client-id',
  GBP_OAUTH_CLIENT_SECRET: 'gbp-client-secret-TEST',
  GBP_OAUTH_REFRESH_TOKEN: 'gbp-refresh-TEST',
  GBP_ACCOUNT_NAME: 'accounts/111',
  GBP_LOCATION_NAME: 'locations/222',
};

function cache() {
  return { at: 0, value: null, inflight: null, retryAt: 0 };
}

function review(fields) {
  return {
    reviewId: fields.id,
    reviewer: { displayName: fields.author },
    starRating: fields.star || 'FIVE',
    comment: fields.comment,
    createTime: fields.createTime || '',
    updateTime: fields.updateTime || '',
  };
}

function jsonResponse(body, ok = true) {
  return { ok, json: async () => body };
}

function gbpFetch(pages) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const target = String(url);
    calls.push({ url: target, init });
    if (target === 'https://oauth2.googleapis.com/token') {
      return jsonResponse({ access_token: 'gbp-access-TEST', expires_in: 3600 });
    }
    const token = new URL(target).searchParams.get('pageToken') || '';
    const page = pages[token];
    if (!page) return jsonResponse({}, false);
    return jsonResponse(page);
  };
  return { calls, fetchImpl };
}

test('review text cleanup keeps the English translation and maps star names', () => {
  assert.equal(starRating('FIVE'), 5);
  assert.equal(starRating('FOUR'), 4);
  assert.equal(starRating('THREE'), 3);
  assert.equal(starRating('TWO'), 2);
  assert.equal(starRating('ONE'), 1);
  assert.equal(cleanReviewComment('(Translated by Google) They made the sale simple.\n\n(Original)\nIls ont simplifie la vente.'), 'They made the sale simple.');
  assert.equal(cleanReviewComment('  Lots   of   space.  '), 'Lots of space.');
  assert.equal(cleanReviewComment('Can&#39;t beat the team.'), "Can't beat the team.");
  assert.equal(reviewMonthLabel('2026-11-30T15:00:00Z'), 'Nov 2026');
  assert.equal(readAllLabel(142), 'Read all 142 reviews on Google');
  assert.equal(readAllLabel(null), 'Read all 140+ reviews on Google');
  assert.doesNotMatch(readAllLabel(142), /\u2014|\u2013/);
});

test('Business Profile reviews page through nextPageToken and keep the newest written reviews', async () => {
  const pages = {
    '': {
      averageRating: 5,
      totalReviewCount: 142,
      nextPageToken: 'page-2',
      reviews: [
        review({ id: 'low', author: 'Low Score', star: 'THREE', comment: 'Leave this out.', updateTime: '2026-12-01T00:00:00Z' }),
        review({ id: 'blank', author: 'No Words', star: 'FIVE', comment: '   ', updateTime: '2026-12-01T00:00:00Z' }),
        review({ id: 'anon', author: '   ', star: 'FIVE', comment: 'No name.', updateTime: '2026-12-01T00:00:00Z' }),
        review({ id: 'old', author: 'Older Person', star: 'FIVE', comment: 'Older words.', updateTime: '2024-04-01T15:00:00Z' }),
      ],
    },
    'page-2': {
      averageRating: 5,
      totalReviewCount: 142,
      nextPageToken: 'page-3',
      reviews: [
        review({
          id: 'translated',
          author: '  Translated   Person  ',
          star: 'FIVE',
          comment: '(Translated by Google) Clean English words.\n\n(Original)\nMots originaux.',
          updateTime: '2026-11-15T15:00:00Z',
        }),
        review({ id: 'spaced', author: 'Spaced Person', star: 'FOUR', comment: '  Lots   of   space.  ', updateTime: '2025-06-01T15:00:00Z' }),
      ],
    },
    'page-3': {
      averageRating: 5,
      totalReviewCount: 142,
      reviews: [
        review({
          id: 'updated',
          author: 'Updated Person',
          star: 'FIVE',
          comment: 'Updated words.',
          createTime: '2020-01-01T00:00:00Z',
          updateTime: '2026-11-30T15:00:00Z',
        }),
        review({ id: 'created', author: 'Created Person', star: 'FOUR', comment: "Can&#39;t beat them.", createTime: '2025-05-02T15:00:00Z' }),
        review({ id: 'two', author: 'Two Stars', star: 'TWO', comment: 'Not shown.', updateTime: '2026-11-20T00:00:00Z' }),
      ],
    },
  };
  const { calls, fetchImpl } = gbpFetch(pages);
  const store = cache();
  const feed = await reviewFeed({ env: ENV, fetchImpl, cache: store, now: 5_000 });
  const again = await reviewFeed({ env: ENV, fetchImpl, cache: store, now: 5_000 + 60_000 });
  assert.equal(feed.source, 'gbp');
  assert.equal(feed.rating, '5.0');
  assert.equal(feed.totalReviewCount, 142);
  assert.equal(feed.reviewOrder, 'newest');
  assert.deepEqual(feed.reviews.map(item => item.author), [
    'Updated Person',
    'Translated Person',
    'Spaced Person',
    'Created Person',
    'Older Person',
  ]);
  assert.equal(feed.reviews[0].when, 'Nov 2026');
  assert.equal(feed.reviews[0].dateIso, '2026-11-30T15:00:00Z');
  assert.equal(feed.reviews[0].rating, 5);
  assert.equal(feed.reviews[1].text, 'Clean English words.');
  assert.equal(feed.reviews[2].text, 'Lots of space.');
  assert.equal(feed.reviews[3].text, "Can't beat them.");
  assert.equal(feed.reviews[3].rating, 4);
  assert.equal(calls.length, 4);
  assert.equal(again.updatedAt, feed.updatedAt);
  assert.equal(calls.length, 4);
  const tokenCall = calls[0];
  assert.equal(tokenCall.url, 'https://oauth2.googleapis.com/token');
  assert.equal(tokenCall.init.method, 'POST');
  assert.match(tokenCall.init.body, /grant_type=refresh_token/);
  assert.match(tokenCall.init.body, /client_secret=gbp-client-secret-TEST/);
  assert.equal(calls[1].url, 'https://mybusiness.googleapis.com/v4/accounts/111/locations/222/reviews?pageSize=50');
  assert.equal(calls[2].url, 'https://mybusiness.googleapis.com/v4/accounts/111/locations/222/reviews?pageSize=50&pageToken=page-2');
  assert.equal(calls[3].url, 'https://mybusiness.googleapis.com/v4/accounts/111/locations/222/reviews?pageSize=50&pageToken=page-3');
  assert.equal(calls[1].init.headers.Authorization, 'Bearer gbp-access-TEST');
  const cards = displayReviewCards(feed, GOOGLE_QUOTES);
  assert.equal(cards[0].name, 'Updated Person');
  assert.equal(cards.some(card => card.name === GOOGLE_QUOTES[0].name), false);
  const fallback = displayReviewCards({ source: 'fallback', reviews: [] }, GOOGLE_QUOTES);
  assert.equal(fallback[0].text, GOOGLE_QUOTES[0].text);
});

test('the public reviews payload hides tokens and stops at the newest 30', async () => {
  const reviews = Array.from({ length: 31 }, (_, index) => review({
    id: 'n' + index,
    author: 'Person ' + index,
    comment: 'Words ' + index,
    updateTime: new Date(Date.UTC(2024, 0, 1) + index * 86400000).toISOString(),
  }));
  const { fetchImpl } = gbpFetch({ '': { averageRating: 4.8, totalReviewCount: 142, reviews } });
  const payload = await publicGoogleReviews({ env: ENV, fetchImpl, cache: cache(), now: 9_000 });
  const raw = JSON.stringify(payload);
  assert.equal(payload.source, 'gbp');
  assert.equal(payload.averageRating, 4.8);
  assert.equal(payload.totalReviewCount, 142);
  assert.equal(payload.reviewCountReturned, GBP_DISPLAY_LIMIT);
  assert.equal(payload.reviews.length, 30);
  assert.equal(payload.reviews[0].id, 'n30');
  assert.equal(payload.reviews.some(item => item.id === 'n0'), false);
  assert.deepEqual(Object.keys(payload).sort(), ['averageRating', 'reviewCountReturned', 'reviews', 'source', 'totalReviewCount', 'updatedAt']);
  assert.deepEqual(Object.keys(payload.reviews[0]).sort(), ['author', 'dateIso', 'id', 'rating', 'text', 'when']);
  assert.equal(raw.includes('gbp-client-secret-TEST'), false);
  assert.equal(raw.includes('gbp-refresh-TEST'), false);
  assert.equal(raw.includes('gbp-access-TEST'), false);
  assert.equal(raw.includes('accounts/111'), false);
  assert.equal(raw.includes('locations/222'), false);
  assert.equal(raw.includes('Bearer'), false);
});

test('pagination stops at 10 pages and at 500 raw reviews', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    const target = String(url);
    calls.push(target);
    if (target.includes('oauth2')) return jsonResponse({ access_token: 'gbp-access-TEST' });
    const token = new URL(target).searchParams.get('pageToken') || '0';
    const page = Number(token);
    return jsonResponse({
      averageRating: 5,
      totalReviewCount: 142,
      nextPageToken: String(page + 1),
      reviews: [review({ id: 'p' + page, author: 'Page ' + page, comment: 'Page words.', updateTime: '2026-01-02T00:00:00Z' })],
    });
  };
  const feed = await reviewFeed({ env: ENV, fetchImpl, cache: cache(), now: 12_000 });
  assert.equal(calls.filter(url => url.includes('/reviews')).length, GBP_PAGE_LIMIT);
  assert.equal(feed.reviews.length, GBP_PAGE_LIMIT);
  const bulky = [];
  const bulkyFetch = async (url) => {
    bulky.push(String(url));
    if (String(url).includes('oauth2')) return jsonResponse({ access_token: 'gbp-access-TEST' });
    return jsonResponse({
      averageRating: 5,
      totalReviewCount: 900,
      nextPageToken: 'more',
      reviews: Array.from({ length: 500 }, (_, index) => review({
        id: 'b' + index,
        author: 'Bulk ' + index,
        comment: 'Bulk words.',
        updateTime: '2026-02-02T00:00:00Z',
      })),
    });
  };
  await reviewFeed({ env: ENV, fetchImpl: bulkyFetch, cache: cache(), now: 13_000 });
  assert.equal(bulky.filter(url => url.includes('/reviews')).length, 1);
});

test('a fresh cache is shared, and a stale cache refreshes without blocking', async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let tokens = 0;
  const fetchImpl = async (url) => {
    if (String(url).includes('oauth2')) {
      tokens += 1;
      if (tokens > 1) await gate;
      return jsonResponse({ access_token: 'gbp-access-TEST' });
    }
    return jsonResponse({
      averageRating: 5,
      totalReviewCount: 142,
      reviews: [review({ id: 'one', author: 'Only Person', comment: 'Only words.', updateTime: '2026-11-30T15:00:00Z' })],
    });
  };
  const store = cache();
  let now = 20_000;
  const first = reviewFeed({ env: ENV, fetchImpl, cache: store, now: () => now });
  const second = reviewFeed({ env: ENV, fetchImpl, cache: store, now: () => now });
  const [left, right] = await Promise.all([first, second]);
  assert.equal(left, right);
  assert.equal(tokens, 1);
  now = 20_000 + GBP_CACHE_MS + 50;
  const stale = await reviewFeed({ env: ENV, fetchImpl, cache: store, now: () => now });
  const again = await reviewFeed({ env: ENV, fetchImpl, cache: store, now: () => now });
  assert.equal(stale.updatedAt, left.updatedAt);
  assert.equal(again.updatedAt, left.updatedAt);
  assert.equal(tokens, 2);
  const pending = store.inflight;
  release();
  await pending;
  assert.notEqual(store.value.updatedAt, left.updatedAt);
  assert.equal(store.value.reviews[0].text, 'Only words.');
});

test('missing credentials or a Google error fall back without leaking secrets', async () => {
  let calls = 0;
  const missing = await reviewFeed({
    env: {},
    cache: cache(),
    now: 30_000,
    fetchImpl: async () => { calls += 1; return jsonResponse({}); },
  });
  assert.equal(calls, 0);
  assert.equal(missing.source, 'fallback');
  assert.equal(missing.live, false);
  assert.deepEqual(missing.reviews, []);
  const blocked = await reviewFeed({
    env: { ...ENV, GBP_ACCOUNT_NAME: 'https://evil.example' },
    cache: cache(),
    now: 31_000,
    fetchImpl: async () => { calls += 1; return jsonResponse({}); },
  });
  assert.equal(calls, 0);
  assert.equal(blocked.source, 'fallback');
  let tokenCalls = 0;
  let placesCalls = 0;
  const failed = await reviewFeed({
    env: { ...ENV, GOOGLE_PLACES_API_KEY: 'places-test-key' },
    cache: cache(),
    now: 40_000_000_000,
    fetchImpl: async (url) => {
      if (String(url).includes('oauth2')) {
        tokenCalls += 1;
        return jsonResponse({}, false);
      }
      placesCalls += 1;
      return jsonResponse({
        rating: 5,
        userRatingCount: 142,
        reviews: [{ rating: 5, text: { text: 'Places words.' }, authorAttribution: { displayName: 'Places Person' } }],
      });
    },
  });
  assert.equal(failed.source, 'places');
  assert.equal(failed.rating, '5.0');
  assert.equal(failed.totalReviewCount, 142);
  assert.equal(failed.reviews[0].text, 'Places words.');
  assert.equal(tokenCalls, 1);
  assert.equal(placesCalls, 1);
  const raw = JSON.stringify(await publicGoogleReviews({
    env: { ...ENV, GOOGLE_PLACES_API_KEY: 'places-test-key' },
    cache: cache(),
    now: 41_000_000_000,
    fetchImpl: async (url) => {
      if (String(url).includes('oauth2')) throw new Error('down');
      return jsonResponse({ rating: 5, userRatingCount: 3, reviews: [] });
    },
  }));
  assert.equal(raw.includes('gbp-client-secret-TEST'), false);
  assert.equal(raw.includes('places-test-key'), false);
  assert.match(raw, /"source":"places"/);
  const quiet = cache();
  let gbpCalls = 0;
  let placesCallsAfter = 0;
  const down = async (url) => {
    if (String(url).includes('oauth2') || String(url).includes('mybusiness')) gbpCalls += 1;
    else placesCallsAfter += 1;
    throw new Error('down');
  };
  const firstDown = await reviewFeed({ env: ENV, cache: quiet, now: 42_000_000_000, fetchImpl: down });
  const secondDown = await reviewFeed({ env: ENV, cache: quiet, now: 42_000_001_000, fetchImpl: down });
  assert.equal(firstDown.source, 'fallback');
  assert.equal(secondDown.source, 'fallback');
  assert.equal(gbpCalls, 1);
  assert.equal(placesCallsAfter, 0);
});

test('the reviews route and the home feed stay free of secrets and partnership claims', async () => {
  const route = await fs.readFile('app/api/google-reviews/route.ts', 'utf8');
  const source = await fs.readFile('lib/google-reviews.mjs', 'utf8');
  const proof = await fs.readFile('components/ProofBar.tsx', 'utf8');
  const block = await fs.readFile('components/ReviewsBlock.tsx', 'utf8');
  const feed = await fs.readFile('components/ReviewFeed.tsx', 'utf8');
  assert.match(route, /publicGoogleReviews/);
  assert.match(route, /no-store/);
  assert.doesNotMatch(route, /GBP_OAUTH|access_token|refresh_token|accounts\//);
  assert.doesNotMatch(source, /writeFile|appendFile|createWriteStream/);
  assert.match(proof, /data-reviews=\{place\.live \? 'live' : 'fallback'\}/);
  assert.match(proof, /data-reviews-source=\{place\.source\}/);
  assert.match(proof, /data-reviews-count=\{place\.totalReviewCount \?\? 0\}/);
  assert.match(proof, /quotesFor\('home'\)/);
  assert.match(proof, /readAllLabel\(place\.count\)/);
  const live = await fs.readFile('components/LiveReviews.tsx', 'utf8');
  assert.match(live, /data-reviews-source=\{source\}/);
  assert.match(live, /\/api\/google-reviews\//);
  assert.match(block, /5\.0 from 140\+ Google reviews/);
  assert.match(block, /Reviews from Google/);
  assert.doesNotMatch(block, /reviewFeed\(/);
  assert.match(feed, /See all reviews on Google/);
  assert.match(feed, /prefers-reduced-motion/);
  assert.match(feed, /Previous reviews/);
  assert.match(feed, /Next reviews/);
  assert.doesNotMatch(live, /google-reviews\.mjs/);
  assert.doesNotMatch(proof + block + feed + source + live, /in partnership with Google|endorsed by Google|Google Partner/i);
  assert.doesNotMatch(proof + block + route + source + live, /\u2014|\u2013/);
});
