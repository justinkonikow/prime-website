// Place Details for the reviews block. The Place ID is the only Google value
// kept in source. Review text is not written to disk. A short in-memory cache
// avoids calling Places on every page view.

export const PLACE_ID = 'ChIJvWzs9QDyLogRB9YT58bQLWQ';
const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=PRIME%20Real%20Estate%20Brokerage&query_place_id=' + PLACE_ID;
const CACHE_MS = 15 * 60 * 1000;
let cache = { at: 0, value: null };

export function reviewsFallback() {
  return {
    live: false,
    rating: null,
    count: null,
    reviews: [],
    mapsUrl: MAPS_URL,
  };
}

function ratingLabel(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 5) return '';
  return number.toFixed(1);
}

export function normalizePlace(payload) {
  if (!payload || typeof payload !== 'object') return reviewsFallback();
  const rating = ratingLabel(payload.rating);
  const count = Number.isInteger(payload.userRatingCount) && payload.userRatingCount >= 0 ? payload.userRatingCount : null;
  const mapsUrl = typeof payload.googleMapsUri === 'string' && payload.googleMapsUri.startsWith('https://')
    ? payload.googleMapsUri
    : MAPS_URL;
  const reviews = [];
  if (Array.isArray(payload.reviews)) {
    for (const review of payload.reviews) {
      if (!review || typeof review !== 'object') continue;
      const author = review.authorAttribution && typeof review.authorAttribution === 'object' ? review.authorAttribution : {};
      const name = typeof author.displayName === 'string' ? author.displayName.trim() : '';
      if (!name) continue;
      const text = review.text && typeof review.text.text === 'string' ? review.text.text : '';
      const stars = Number(review.rating);
      reviews.push({
        id: typeof review.name === 'string' ? review.name : name + ':' + (review.relativePublishTimeDescription || reviews.length),
        authorName: publicReviewerName(name),
        authorUrl: typeof author.uri === 'string' && author.uri.startsWith('https://') ? author.uri : '',
        rating: Number.isFinite(stars) ? stars : null,
        when: typeof review.relativePublishTimeDescription === 'string' ? review.relativePublishTimeDescription : '',
        text,
        reviewUrl: typeof review.googleMapsUri === 'string' && review.googleMapsUri.startsWith('https://') ? review.googleMapsUri : '',
      });
    }
  }
  const quotes = reviews.filter(review => review.text).slice(0, 3);
  if (!rating && count == null && !quotes.length) return { ...reviewsFallback(), mapsUrl };
  return { live: true, rating, count, reviews: quotes, mapsUrl };
}

export function publicReviewerName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] || '';
  return parts[0] + ' ' + parts[parts.length - 1].charAt(0).toUpperCase() + '.';
}

export function proofItems(place, env = process.env) {
  const items = [];
  if (place?.live && place.rating && place.count != null) items.push(place.rating + ' from ' + place.count.toLocaleString('en-CA') + ' Google reviews');
  else items.push('5.0 from 140+ Google reviews');
  items.push('Full-service brokerage since 2015');
  const year = String(env?.COMMERCIAL_AWARD_YEAR || '').trim();
  if (/^\d{4}$/.test(year)) items.push('Consumer Choice Award: Commercial Brokerage of the Year ' + year);
  items.push('London Inc. Best Places to Work 2021');
  items.push('McGillivray Trusted Agents');
  items.push('As seen on Lakefront Luxury');
  return items;
}

export async function placeDetails({ env = process.env, fetchImpl = fetch, now = Date.now() } = {}) {
  if (cache.value && now - cache.at < CACHE_MS) return cache.value;
  const key = typeof env.GOOGLE_PLACES_API_KEY === 'string' ? env.GOOGLE_PLACES_API_KEY.trim() : '';
  if (!key) return reviewsFallback();
  try {
    const response = await fetchImpl('https://places.googleapis.com/v1/places/' + PLACE_ID, {
      headers: {
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'rating,userRatingCount,reviews,googleMapsUri',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
    if (!response?.ok) return reviewsFallback();
    const payload = await response.json();
    const value = normalizePlace(payload);
    if (value.live) cache = { at: now, value };
    return value;
  } catch {
    return reviewsFallback();
  }
}
