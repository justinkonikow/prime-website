// Google Business Profile reviews. Tokens and review text stay in memory.
// Nothing in this module writes review text to disk.

import { placeDetails, publicReviewerName, reviewsFallback } from './google-place.mjs';
import { reviewCards } from './review-quotes.mjs';

export const GBP_CACHE_MS = 6 * 60 * 60 * 1000;
export const GBP_RETRY_MS = 5 * 60 * 1000;
export const GBP_PAGE_LIMIT = 10;
export const GBP_REVIEW_LIMIT = 500;
export const GBP_DISPLAY_LIMIT = 30;
const REQUEST_TIMEOUT_MS = 6000;
const STAR = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const memory = { at: 0, value: null, inflight: null, retryAt: 0 };

export function resetGoogleReviewsCache() {
  memory.at = 0;
  memory.value = null;
  memory.inflight = null;
  memory.retryAt = 0;
}

function storeFor(options) {
  return options.cache || memory;
}

function clock(options) {
  if (typeof options.now === 'function') return options.now();
  if (typeof options.now === 'number') return options.now;
  return Date.now();
}

function formatRating(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 5) return '';
  return number.toFixed(1);
}

export function starRating(value) {
  if (typeof value === 'string' && STAR[value.trim()]) return STAR[value.trim()];
  const number = Number(value);
  if (number === 1 || number === 2 || number === 3 || number === 4 || number === 5) return number;
  return 0;
}

export function reviewMonthLabel(iso) {
  const ms = Date.parse(String(iso || ''));
  if (!Number.isFinite(ms)) return '';
  const date = new Date(ms);
  return MONTHS[date.getUTCMonth()] + ' ' + date.getUTCFullYear();
}

function decodeEntities(value) {
  return String(value || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#0*39;|&#x0*27;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (match, digits) => {
      const code = Number(digits);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : match;
    })
    .replace(/&#x([0-9a-f]+);/gi, (match, digits) => {
      const code = parseInt(digits, 16);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : match;
    });
}

export function cleanReviewComment(comment) {
  let text = decodeEntities(comment);
  const translated = text.match(/\(\s*Translated by Google\s*\)\s*([\s\S]*?)\s*\(\s*Original\s*\)/i);
  if (translated) text = translated[1];
  else text = text.replace(/\(\s*Translated by Google\s*\)\s*/i, '');
  return text.replace(/\s+/g, ' ').trim();
}

export function readAllLabel(count) {
  if (count == null) return 'Read all 140+ reviews on Google';
  return 'Read all ' + Number(count).toLocaleString('en-CA') + ' reviews on Google';
}

function gbpConfig(env) {
  const read = key => (typeof env?.[key] === 'string' ? env[key].trim() : '');
  const clientId = read('GBP_OAUTH_CLIENT_ID');
  const clientSecret = read('GBP_OAUTH_CLIENT_SECRET');
  const refreshToken = read('GBP_OAUTH_REFRESH_TOKEN');
  const account = read('GBP_ACCOUNT_NAME');
  const location = read('GBP_LOCATION_NAME');
  if (!clientId || !clientSecret || !refreshToken || !account || !location) return null;
  if (!/^accounts\/\d+$/.test(account) || !/^locations\/\d+$/.test(location)) return null;
  return { clientId, clientSecret, refreshToken, account, location };
}

function normalizeOne(review) {
  if (!review || typeof review !== 'object') return null;
  const rating = starRating(review.starRating);
  if (rating < 4) return null;
  const text = cleanReviewComment(review.comment);
  if (!text) return null;
  const reviewer = review.reviewer && typeof review.reviewer === 'object' ? review.reviewer : {};
  const author = publicReviewerName(reviewer.displayName);
  if (!author) return null;
  const updated = typeof review.updateTime === 'string' ? review.updateTime : '';
  const created = typeof review.createTime === 'string' ? review.createTime : '';
  const dateIso = updated || created;
  const id = typeof review.reviewId === 'string' ? review.reviewId.trim() : '';
  if (!id) return null;
  return { id, author, rating, text, dateIso, when: reviewMonthLabel(dateIso), sortAt: Date.parse(dateIso) || 0 };
}

export function normalizeGbpPages(pages) {
  let averageRating = null;
  let totalReviewCount = null;
  const reviews = [];
  for (const page of pages || []) {
    if (!page || typeof page !== 'object') continue;
    if (averageRating == null && Number.isFinite(Number(page.averageRating))) averageRating = Number(page.averageRating);
    if (totalReviewCount == null && Number.isInteger(page.totalReviewCount) && page.totalReviewCount >= 0) {
      totalReviewCount = page.totalReviewCount;
    }
    const list = Array.isArray(page.reviews) ? page.reviews : [];
    for (const review of list) {
      const normalized = normalizeOne(review);
      if (normalized) reviews.push(normalized);
    }
  }
  reviews.sort((a, b) => b.sortAt - a.sortAt || String(a.id).localeCompare(String(b.id)));
  return { averageRating, totalReviewCount, reviews };
}

async function accessToken(config, fetchImpl) {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: config.clientId,
    client_secret: config.clientSecret,
    refresh_token: config.refreshToken,
  });
  const response = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response?.ok) throw new Error('Google reviews are unavailable');
  const payload = typeof response.json === 'function' ? await response.json() : null;
  const token = payload && typeof payload.access_token === 'string' ? payload.access_token : '';
  if (!token) throw new Error('Google reviews are unavailable');
  return token;
}

async function fetchGbp(config, fetchImpl) {
  const token = await accessToken(config, fetchImpl);
  const pages = [];
  const seen = new Set();
  let pageToken = '';
  let collected = 0;
  for (let page = 0; page < GBP_PAGE_LIMIT && collected < GBP_REVIEW_LIMIT; page += 1) {
    const url = 'https://mybusiness.googleapis.com/v4/' + config.account + '/' + config.location
      + '/reviews?pageSize=50' + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
    let response;
    try {
      response = await fetchImpl(url, {
        headers: { Authorization: 'Bearer ' + token, accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      if (pages.length) break;
      throw error;
    }
    if (!response?.ok) {
      if (pages.length) break;
      throw new Error('Google reviews are unavailable');
    }
    const payload = typeof response.json === 'function' ? await response.json() : null;
    pages.push(payload);
    collected += payload && Array.isArray(payload.reviews) ? payload.reviews.length : 0;
    const next = payload && typeof payload.nextPageToken === 'string' ? payload.nextPageToken : '';
    if (!next || seen.has(next)) break;
    seen.add(next);
    pageToken = next;
  }
  const normalized = normalizeGbpPages(pages);
  if (normalized.totalReviewCount == null && !normalized.reviews.length) throw new Error('Google reviews are unavailable');
  return normalized;
}

function stamp(normalized, now) {
  return {
    source: 'gbp',
    live: true,
    rating: formatRating(normalized.averageRating),
    count: normalized.totalReviewCount,
    averageRating: normalized.averageRating,
    totalReviewCount: normalized.totalReviewCount,
    reviews: normalized.reviews.map(({ sortAt, ...review }) => review),
    mapsUrl: reviewsFallback().mapsUrl,
    returned: normalized.reviews.length,
    reviewOrder: 'newest',
    updatedAt: new Date(now).toISOString(),
  };
}

function fromPlaces(place, now) {
  if (place?.live) {
    return {
      source: 'places',
      live: true,
      rating: place.rating,
      count: place.count,
      averageRating: place.rating ? Number(place.rating) : null,
      totalReviewCount: place.count,
      reviews: place.reviews,
      mapsUrl: place.mapsUrl,
      returned: place.returned,
      reviewOrder: place.reviewOrder || '',
      updatedAt: new Date(now).toISOString(),
    };
  }
  return {
    source: 'fallback',
    live: false,
    rating: null,
    count: null,
    averageRating: null,
    totalReviewCount: null,
    reviews: [],
    mapsUrl: place?.mapsUrl || reviewsFallback().mapsUrl,
    returned: 0,
    reviewOrder: '',
    updatedAt: new Date(now).toISOString(),
  };
}

async function refresh(store, options) {
  const config = gbpConfig(options.env || process.env);
  if (!config) return null;
  const normalized = await fetchGbp(config, options.fetchImpl || fetch);
  const now = clock(options);
  const value = stamp(normalized, now);
  store.value = value;
  store.at = now;
  store.retryAt = 0;
  return value;
}

async function placesFallback(options, now) {
  const place = await placeDetails({
    env: options.env || process.env,
    fetchImpl: options.fetchImpl || fetch,
    now,
  });
  return fromPlaces(place, clock(options));
}

async function loadCold(store, options) {
  const now = clock(options);
  try {
    const value = await refresh(store, options);
    if (value) return value;
  } catch {
    store.retryAt = clock(options) + GBP_RETRY_MS;
  }
  return placesFallback(options, now);
}

export async function reviewFeed(options = {}) {
  const store = storeFor(options);
  const now = clock(options);
  if (store.value && now - store.at < GBP_CACHE_MS) return store.value;
  if (store.value && now < store.retryAt) return store.value;
  if (!store.value && store.retryAt && now < store.retryAt) return placesFallback(options, now);
  if (store.value) {
    if (!store.inflight) {
      store.inflight = refresh(store, options).then(value => {
        if (!value) store.retryAt = clock(options) + GBP_RETRY_MS;
        return value;
      }).catch(() => {
        store.retryAt = clock(options) + GBP_RETRY_MS;
        return null;
      }).finally(() => {
        store.inflight = null;
      });
    }
    return store.value;
  }
  if (!store.inflight) {
    store.inflight = loadCold(store, options).finally(() => {
      store.inflight = null;
    });
  }
  return store.inflight;
}

export function displayReviewCards(feed, curated) {
  if (feed?.source === 'gbp') {
    const cards = (feed.reviews || []).slice(0, GBP_DISPLAY_LIMIT).map(review => ({
      id: String(review.id || ''),
      name: String(review.author || ''),
      when: String(review.when || ''),
      text: String(review.text || ''),
      rating: Number(review.rating) || 0,
    })).filter(card => card.name && card.text && card.rating >= 4);
    if (cards.length) return cards;
  }
  const live = (feed?.reviews || []).map(review => ({
    id: review.id,
    authorName: review.authorName || review.author || review.name || '',
    when: review.when || '',
    text: review.text || '',
    rating: review.rating,
  }));
  return reviewCards(live, curated);
}

export function publicReviewPayload(feed) {
  const source = feed?.source === 'gbp' || feed?.source === 'places' ? feed.source : 'fallback';
  const list = source === 'gbp' ? (feed.reviews || []).slice(0, GBP_DISPLAY_LIMIT) : (feed?.reviews || []);
  const reviews = list.map(review => ({
    id: String(review.id || ''),
    author: String(review.author || review.authorName || ''),
    rating: Number(review.rating) || 0,
    text: String(review.text || ''),
    dateIso: String(review.dateIso || ''),
    when: String(review.when || ''),
  }));
  return {
    source,
    averageRating: feed?.averageRating ?? null,
    totalReviewCount: Number.isInteger(feed?.totalReviewCount) ? feed.totalReviewCount : null,
    reviewCountReturned: reviews.length,
    updatedAt: typeof feed?.updatedAt === 'string' ? feed.updatedAt : '',
    reviews,
  };
}

export async function publicGoogleReviews(options) {
  return publicReviewPayload(await reviewFeed(options));
}
