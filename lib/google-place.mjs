// Place Details for the reviews strip. The Place ID is the only Google value
// kept in source. Review text is not written to disk. Successes are cached
// for 24 hours. The API key stays on the server.

export const PLACE_ID = 'ChIJvWzs9QDyLogRB9YT58bQLWQ';
export const PLACE_REVALIDATE_SECONDS = 24 * 60 * 60;
export const REVIEW_TEXT_LIMIT = 280;
const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=PRIME%20Real%20Estate%20Brokerage&query_place_id=' + PLACE_ID;
const CACHE_MS = PLACE_REVALIDATE_SECONDS * 1000;
const FIELD_MASK = 'rating,userRatingCount,reviews';
let cache = { at: 0, value: null };

export function reviewsFallback() {
  return {
    live: false,
    rating: null,
    count: null,
    reviews: [],
    mapsUrl: MAPS_URL,
    returned: 0,
    reviewOrder: '',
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
      const localized = review.text && typeof review.text === 'object' ? review.text.text : review.text;
      const original = review.originalText && typeof review.originalText === 'object' ? review.originalText.text : '';
      const text = trimReviewText(typeof localized === 'string' && localized.trim() ? localized : original);
      const stars = Number(review.rating);
      if (stars !== 4 && stars !== 5) continue;
      if (!text) continue;
      reviews.push({
        id: typeof review.name === 'string' ? review.name : name + ':' + (review.relativePublishTimeDescription || reviews.length),
        authorName: publicReviewerName(name),
        authorUrl: typeof author.uri === 'string' && author.uri.startsWith('https://') ? author.uri : '',
        authorPhoto: typeof author.photoUri === 'string' && author.photoUri.startsWith('https://') ? author.photoUri : '',
        rating: stars,
        when: typeof review.relativePublishTimeDescription === 'string' ? review.relativePublishTimeDescription : '',
        text,
        reviewUrl: typeof review.googleMapsUri === 'string' && review.googleMapsUri.startsWith('https://') ? review.googleMapsUri : '',
      });
    }
  }
  const quotes = reviews.slice(0, 5);
  const returned = Array.isArray(payload.reviews) ? payload.reviews.length : 0;
  if (!rating && count == null && !quotes.length) return { ...reviewsFallback(), mapsUrl, returned };
  return { live: true, rating, count, reviews: quotes, mapsUrl, returned, reviewOrder: '' };
}

export function publicReviewerName(name) {
  return String(name || '').replace(/\s+/g, ' ').trim();
}

export function trimReviewText(text) {
  const value = String(text || '').replace(/\s+/g, ' ').trim();
  if (value.length <= REVIEW_TEXT_LIMIT) return value;
  return value.slice(0, REVIEW_TEXT_LIMIT).trimEnd() + '...';
}

export function proofItems(place) {
  const items = [];
  if (place?.live && place.rating && place.count != null) items.push(place.rating + ' from ' + place.count.toLocaleString('en-CA') + ' Google reviews');
  else items.push('5.0 from 140+ Google reviews');
  items.push('The PRIME platform since 2015');
  return items;
}

function normalizeLegacyReviews(payload) {
  const list = payload && payload.result && Array.isArray(payload.result.reviews) ? payload.result.reviews : [];
  const reviews = [];
  for (const review of list) {
    if (!review || typeof review !== 'object') continue;
    const name = publicReviewerName(review.author_name);
    const text = trimReviewText(review.text);
    const stars = Number(review.rating);
    if (!name || !text || (stars !== 4 && stars !== 5)) continue;
    reviews.push({
      id: 'legacy:' + name + ':' + (review.time || reviews.length),
      authorName: name,
      authorUrl: typeof review.author_url === 'string' && review.author_url.startsWith('https://') ? review.author_url : '',
      authorPhoto: typeof review.profile_photo_url === 'string' && review.profile_photo_url.startsWith('https://') ? review.profile_photo_url : '',
      rating: stars,
      when: typeof review.relative_time_description === 'string' ? review.relative_time_description : '',
      text,
      reviewUrl: '',
    });
  }
  return reviews.slice(0, 5);
}

async function legacyNewestReviews(key, fetchImpl) {
  const url = 'https://maps.googleapis.com/maps/api/place/details/json?place_id=' + PLACE_ID
    + '&fields=reviews&reviews_sort=newest&language=en&key=' + encodeURIComponent(key);
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(4000) });
  if (!response?.ok) return [];
  const payload = await response.json();
  return normalizeLegacyReviews(payload);
}

export async function placeDetails({ env = process.env, fetchImpl = fetch, now = Date.now() } = {}) {
  const key = typeof env.GOOGLE_PLACES_API_KEY === 'string' ? env.GOOGLE_PLACES_API_KEY.trim() : '';
  if (!key) return reviewsFallback();
  if (cache.value && now - cache.at < CACHE_MS) return cache.value;
  try {
    const response = await fetchImpl('https://places.googleapis.com/v1/places/' + PLACE_ID + '?languageCode=en', {
      headers: {
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': FIELD_MASK,
      },
      next: { revalidate: PLACE_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(4000),
    });
    if (!response?.ok) return reviewsFallback();
    const payload = await response.json();
    const value = normalizePlace(payload);
    if (value.live && !value.reviews.length) {
      try {
        const newest = await legacyNewestReviews(key, fetchImpl);
        if (newest.length) {
          value.reviews = newest;
          value.reviewOrder = 'newest';
        }
      } catch {
        // The rating from Places API (New) still stands when the newest-sort call fails.
      }
    }
    if (value.live) cache = { at: now, value };
    return value;
  } catch {
    return reviewsFallback();
  }
}
