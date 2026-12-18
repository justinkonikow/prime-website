import { displayReviewCards, readAllLabel } from '../lib/google-reviews.mjs';
import { reviewsFallback } from '../lib/google-place.mjs';
import { GOOGLE_QUOTES } from '../lib/review-quotes.mjs';
import { LiveReviews } from './LiveReviews';

type CuratedQuote = {
  id: string;
  name: string;
  when: string;
  text: string;
};

const FALLBACK_LINE = '5.0 from 140+ Google reviews';

export async function ReviewsBlock({ quotes = [] }: { quotes?: CuratedQuote[] }) {
  const curated = quotes.length ? quotes : GOOGLE_QUOTES;
  const mapsUrl = reviewsFallback().mapsUrl;
  const cards = displayReviewCards({ source: 'fallback', reviews: [] }, curated);
  return (
    <LiveReviews
      className="reviews-block"
      label="Google reviews"
      attribution="Reviews from Google"
      cards={cards}
      summary={{
        rating: '5.0',
        countLabel: '140+ Google reviews',
        mapsUrl,
        line: FALLBACK_LINE,
        order: '',
        linkLabel: readAllLabel(null),
      }}
    />
  );
}
