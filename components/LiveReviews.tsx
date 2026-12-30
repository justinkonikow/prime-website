'use client';

import { useEffect, useState } from 'react';
import { ReviewFeed, type ReviewCard } from './ReviewFeed';

type Summary = {
  rating: string;
  countLabel: string;
  mapsUrl: string;
  note?: string;
  order?: string;
  linkLabel?: string;
  line?: string;
};

type Payload = {
  source?: string;
  averageRating?: number | null;
  totalReviewCount?: number | null;
  reviews?: Array<{ id?: string; author?: string; rating?: number; text?: string; when?: string }>;
};

function cardsFrom(payload: Payload) {
  return (payload.reviews || []).map(review => ({
    id: String(review.id || ''),
    name: String(review.author || ''),
    when: String(review.when || ''),
    text: String(review.text || ''),
    rating: Number(review.rating) || 0,
  })).filter(card => card.name && card.text && card.rating >= 4);
}

export function LiveReviews({
  cards,
  summary,
  className,
  label,
  attribution,
}: {
  cards: ReviewCard[];
  summary: Summary;
  className: string;
  label: string;
  attribution: string;
}) {
  const [viewCards, setViewCards] = useState(cards);
  const [viewSummary, setViewSummary] = useState(summary);
  const [source, setSource] = useState('fallback');
  const [count, setCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/google-reviews/', { cache: 'no-store', signal: controller.signal })
      .then(response => (response.ok ? response.json() : null))
      .then((payload: Payload | null) => {
        if (!payload || payload.source === 'fallback') return;
        const liveCards = cardsFrom(payload);
        if (!liveCards.length) return;
        const total = Number.isInteger(payload.totalReviewCount) ? payload.totalReviewCount : null;
        const rating = Number(payload.averageRating);
        const ratingLabel = Number.isFinite(rating) ? rating.toFixed(1) : summary.rating;
        if (payload.source === 'gbp') {
          setViewCards(liveCards.slice(0, 30));
          setSource('gbp');
        } else if (payload.source === 'places') {
          const names = new Set(liveCards.map(card => card.name.toLowerCase()));
          setViewCards([...liveCards, ...cards.filter(card => !names.has(card.name.toLowerCase()))]);
          setSource('places');
        } else return;
        setCount(total ?? liveCards.length);
        setViewSummary({
          ...summary,
          rating: ratingLabel,
          countLabel: total != null ? total.toLocaleString('en-CA') + ' Google reviews' : summary.countLabel,
          linkLabel: total != null ? 'Read all ' + total.toLocaleString('en-CA') + ' reviews on Google' : summary.linkLabel,
          order: payload.source === 'gbp' ? 'newest' : summary.order,
          line: '',
        });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [cards, summary]);

  return (
    <section className={className} data-reviews={source === 'fallback' ? 'fallback' : 'live'} data-reviews-source={source} data-reviews-count={count} aria-label={label}>
      {viewSummary.line ? <p className="reviews-score sr-only">{viewSummary.line}</p> : null}
      <ReviewFeed cards={viewCards} summary={viewSummary} />
      <p className="reviews-attribution">{attribution}</p>
    </section>
  );
}
