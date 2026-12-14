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
  if (!rating && count == null && !quotes.length) return { ...reviewsFallback(), mapsUrl };
  return { live: true, rating, count, reviews: quotes, mapsUrl };
}

export function publicReviewerName(name) {
  return String(name || '').replace(/\s+/g, ' ').trim();
}

export function trimReviewText(text) {
  const value = String(text || '').replace(/\s+/g, ' ').trim();
  if (value.length <= REVIEW_TEXT_LIMIT) return value;
  return value.slice(0, REVIEW_TEXT_LIMIT).trimEnd() + '...';
}

export function proofItems(place, env = process.env) {
  const items = [];
  if (place?.live && place.rating && place.count != null) items.push(place.rating + ' from ' + place.count.toLocaleString('en-CA') + ' Google reviews');
  else items.push('5.0 from 140+ Google reviews');
  items.push('Full-service brokerage since 2015');
  const year = String(env?.COMMERCIAL_AWARD_YEAR || '').trim();
  if (/^\d{4}$/.test(year)) items.push('Consumer Choice Award: Commercial Brokerage of the Year ' + year);
  items.push('London Inc. Best Places to Work 2021, an accreditation PRIME won');
  items.push('McGillivray Trusted Agents');
  items.push('As seen on Lakefront Luxury');
  return items;
}

export async function placeDetails({ env = process.env, fetchImpl = fetch, now = Date.now() } = {}) {
  const key = typeof env.GOOGLE_PLACES_API_KEY === 'string' ? env.GOOGLE_PLACES_API_KEY.trim() : '';
  if (!key) return reviewsFallback();
  if (cache.value && now - cache.at < CACHE_MS) return cache.value;
  try {
    const response = await fetchImpl('https://places.googleapis.com/v1/places/' + PLACE_ID, {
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
    if (value.live) {
      const raw = Array.isArray(payload.reviews) ? payload.reviews : [];
      const stars = {};
      let withText = 0;
      let withName = 0;
      for (const review of raw) {
        const star = Number(review && review.rating);
        const bucket = Number.isFinite(star) ? String(star) : 'na';
        stars[bucket] = (stars[bucket] || 0) + 1;
        const localized = review && review.text && typeof review.text === 'object' ? review.text.text : '';
        const original = review && review.originalText && typeof review.originalText === 'object' ? review.originalText.text : '';
        if ((typeof localized === 'string' && localized.trim()) || (typeof original === 'string' && original.trim())) withText += 1;
        if (review && review.authorAttribution && typeof review.authorAttribution.displayName === 'string' && review.authorAttribution.displayName.trim()) withName += 1;
      }
      const keys = [...new Set(raw.flatMap(review => review && typeof review === 'object' ? Object.keys(review) : []))];
      console.info(JSON.stringify({ placesReviews: { raw: raw.length, kept: value.reviews.length, withText, withName, stars, keys } }));
      cache = { at: now, value };
    }
    return value;
  } catch {
    return reviewsFallback();
  }
}
