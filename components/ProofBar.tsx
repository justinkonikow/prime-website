import { connection } from 'next/server';
import { proofItems } from '../lib/google-place.mjs';
import { displayReviewCards, readAllLabel, reviewFeed } from '../lib/google-reviews.mjs';
import { quotesFor } from '../lib/review-quotes.mjs';
import { ReviewFeed } from './ReviewFeed';

export async function ProofBar() {
  await connection();
  const place = await reviewFeed();
  const items = proofItems(place);
  const cards = displayReviewCards(place, quotesFor('home'));
  return (
    <section className="proof-bar" data-proof-bar="true" data-reviews={place.live ? 'live' : 'fallback'} data-reviews-source={place.source} data-reviews-count={place.totalReviewCount ?? 0} data-review-count={place.reviews.length} data-review-returned={place.returned || 0} data-review-order={place.reviewOrder || ''} aria-label="PRIME proof">
      <p className="sr-only">{items[0]}</p>
      <ReviewFeed
        cards={cards}
        summary={{
          rating: place.live && place.rating ? place.rating : '5.0',
          countLabel: place.live && place.count != null ? place.count.toLocaleString('en-CA') + ' Google reviews' : '140+ Google reviews',
          mapsUrl: place.mapsUrl,
          note: items[1],
          order: place.reviewOrder || '',
          linkLabel: readAllLabel(place.count),
        }}
      />
      <p className="reviews-attribution">Reviews from Google</p>
    </section>
  );
}
