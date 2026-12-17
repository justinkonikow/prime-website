import { placeDetails } from '../lib/google-place.mjs';
import { GOOGLE_QUOTES, reviewCards } from '../lib/review-quotes.mjs';
import { ReviewFeed } from './ReviewFeed';

type CuratedQuote = {
  id: string;
  name: string;
  when: string;
  text: string;
};

function summaryFor(place: { live?: boolean; rating?: string | null; count?: number | null; mapsUrl: string; reviewOrder?: string }) {
  if (place.live && place.rating && place.count != null) {
    return {
      rating: place.rating,
      countLabel: place.count.toLocaleString('en-CA') + ' Google reviews',
      mapsUrl: place.mapsUrl,
      order: place.reviewOrder || '',
    };
  }
  return {
    rating: '5.0',
    countLabel: '140+ Google reviews',
    mapsUrl: place.mapsUrl,
    line: '5.0 from 140+ Google reviews',
    order: '',
  };
}

export async function ReviewsBlock({ quotes = [] }: { quotes?: CuratedQuote[] }) {
  const place = await placeDetails();
  const curated = quotes.length ? quotes : GOOGLE_QUOTES;
  const cards = reviewCards(place.reviews, curated);
  const summary = summaryFor(place);
  return (
    <section className="reviews-block" data-reviews={place.live ? 'live' : 'fallback'} data-review-count={place.reviews.length} data-review-returned={place.returned || 0} data-review-order={place.reviewOrder || ''} aria-label="Google reviews">
      {summary.line ? <p className="reviews-score sr-only">{summary.line}</p> : null}
      <ReviewFeed cards={cards} summary={summary} />
      <p className="reviews-attribution">Reviews from Google</p>
    </section>
  );
}
