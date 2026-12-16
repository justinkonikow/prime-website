import { placeDetails, proofItems } from '../lib/google-place.mjs';
import { quotesFor } from '../lib/review-quotes.mjs';
import { GoogleReviewQuotes } from './GoogleReviewQuotes';

export async function ProofBar() {
  const place = await placeDetails();
  const items = proofItems(place);
  return (
    <section className="proof-bar" data-proof-bar="true" data-reviews={place.live ? 'live' : 'fallback'} data-review-count={place.reviews.length} data-review-returned={place.returned || 0} aria-label="PRIME proof">
      <ul>
        {items.map(item => <li key={item}>{item}</li>)}
      </ul>
      <GoogleReviewQuotes quotes={quotesFor('home')} />
      <p className="reviews-attribution"><a href={place.mapsUrl}>See all reviews on Google</a>. Reviews from Google.</p>
    </section>
  );
}
