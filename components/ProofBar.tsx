import { placeDetails, proofItems } from '../lib/google-place.mjs';
import { ReviewsMarquee } from './ReviewsMarquee';

export async function ProofBar() {
  const place = await placeDetails();
  const items = proofItems(place);
  return (
    <section className="proof-bar" data-proof-bar="true" data-reviews={place.live ? 'live' : 'fallback'} data-review-count={place.reviews.length} data-review-returned={place.returned || 0} aria-label="PRIME proof">
      <ul>
        {items.map(item => <li key={item}>{item}</li>)}
      </ul>
      {place.live && place.reviews.length ? <ReviewsMarquee reviews={place.reviews} mapsUrl={place.mapsUrl} /> : null}
      {place.live ? <p className="reviews-attribution"><a href={place.mapsUrl}>See all reviews on Google</a>. Reviews from Google.</p> : null}
    </section>
  );
}
