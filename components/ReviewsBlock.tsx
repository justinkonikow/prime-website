import { placeDetails } from '../lib/google-place.mjs';

export async function ReviewsBlock() {
  const place = await placeDetails();
  if (!place.live) {
    return (
      <section className="reviews-block" data-reviews="fallback" aria-label="Google reviews">
        <p className="reviews-score">5.0 from 140+ Google reviews</p>
        <p><a href={place.mapsUrl}>Read our reviews on Google</a></p>
      </section>
    );
  }
  return (
    <section className="reviews-block" data-reviews="live" aria-label="Google reviews">
      <p className="reviews-score">
        {place.count != null ? place.rating + ' from ' + place.count.toLocaleString('en-CA') + ' Google reviews' : place.rating + ' on Google'}
      </p>
      <ul className="review-list">
        {place.reviews.map(review => (
          <li key={review.id}>
            <p>
              {review.authorUrl ? <a href={review.authorUrl}>{review.authorName}</a> : review.authorName}
              {review.rating != null ? <span> · {review.rating} stars</span> : null}
              {review.when ? <span> · {review.when}</span> : null}
            </p>
            {review.text ? <p>{review.text}</p> : null}
          </li>
        ))}
      </ul>
      <p><a href={place.mapsUrl}>Reviews from Google</a></p>
    </section>
  );
}
