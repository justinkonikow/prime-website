'use client';

import { useState } from 'react';

export type ReviewQuote = {
  id: string;
  authorName: string;
  authorUrl: string;
  authorPhoto: string;
  rating: number;
  when: string;
  text: string;
  reviewUrl: string;
};

function Quote({ review, hidden }: { review: ReviewQuote; hidden?: boolean }) {
  const readUrl = review.reviewUrl || review.authorUrl;
  return (
    <li className="review-card" data-review-card={hidden ? undefined : 'true'}>
      <p className="review-byline">
        {review.authorPhoto ? <img src={review.authorPhoto} alt="" width={36} height={36} /> : null}
        {review.authorUrl ? <a href={review.authorUrl} tabIndex={hidden ? -1 : undefined}>{review.authorName}</a> : review.authorName}
        <span>{review.rating} stars</span>
        {review.when ? <span>{review.when}</span> : null}
      </p>
      <p>{review.text}</p>
      {readUrl ? <p><a href={readUrl} tabIndex={hidden ? -1 : undefined}>Read on Google</a></p> : null}
    </li>
  );
}

export function ReviewsMarquee({ reviews, mapsUrl }: { reviews: ReviewQuote[]; mapsUrl: string }) {
  const [paused, setPaused] = useState(false);
  if (!reviews.length) return null;
  const loop = reviews.length > 1;
  return (
    <div
      className={loop ? 'reviews-marquee' : 'reviews-marquee reviews-static'}
      data-paused={paused ? 'true' : 'false'}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      onTouchCancel={() => setPaused(false)}
    >
      <div className="reviews-track">
        <ul>
          {reviews.map(review => <Quote key={review.id} review={review} />)}
        </ul>
        {loop ? (
          <ul className="reviews-clone" aria-hidden="true" inert>
            {reviews.map(review => <Quote key={review.id + '-clone'} review={{ ...review, reviewUrl: review.reviewUrl || mapsUrl }} hidden />)}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
