import { placeDetails } from '../lib/google-place.mjs';
import { ReviewsMarquee } from './ReviewsMarquee';
import { GoogleReviewQuotes } from './GoogleReviewQuotes';

type CuratedQuote = {
  id: string;
  name: string;
  when: string;
  text: string;
};

function scoreLine(place: { rating?: string | null; count?: number | null }) {
  if (place.count != null && place.rating) return place.rating + ' from ' + place.count.toLocaleString('en-CA') + ' Google reviews';
  if (place.rating) return place.rating + ' on Google';
  return '';
}

export async function ReviewsBlock({ quotes = [] }: { quotes?: CuratedQuote[] }) {
  const place = await placeDetails();
  const curated = quotes.length ? <GoogleReviewQuotes quotes={quotes} /> : null;
  if (!place.live) {
    return (
      <section className="reviews-block" data-reviews="fallback" data-review-count="0" data-review-returned="0" aria-label="Google reviews">
        <p className="reviews-score">5.0 from 140+ Google reviews</p>
        {curated}
        <p><a href={place.mapsUrl}>Read our reviews on Google</a></p>
      </section>
    );
  }
  const line = scoreLine(place);
  return (
    <section className="reviews-block" data-reviews="live" data-review-count={place.reviews.length} data-review-returned={place.returned || 0} aria-label="Google reviews">
      {line ? <p className="reviews-score">{line}</p> : null}
      {curated || <ReviewsMarquee reviews={place.reviews} mapsUrl={place.mapsUrl} />}
      <p><a href={place.mapsUrl}>See all reviews on Google</a></p>
      <p className="reviews-attribution">Reviews from Google</p>
    </section>
  );
}
