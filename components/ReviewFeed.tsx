'use client';

import { useEffect, useRef, useState } from 'react';

export type ReviewCard = {
  id: string;
  name: string;
  when: string;
  text: string;
  rating: number;
};

type Summary = {
  rating: string;
  countLabel: string;
  mapsUrl: string;
  note?: string;
  order?: string;
  linkLabel?: string;
};

function Stars({ rating }: { rating: number }) {
  const value = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <span className="g-stars" role="img" aria-label={value + ' out of 5 stars'}>
      {Array.from({ length: 5 }, (_, index) => (
        <svg key={index} viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path fill={index < value ? '#FBBC05' : '#e3dfd6'} d="M10 1.6l2.47 5 5.53.8-4 3.9.94 5.5L10 14.3 4.06 16.8 5 11.3 1 7.4l5.53-.8L10 1.6z" />
        </svg>
      ))}
    </span>
  );
}

function Card({ card, hidden, expanded, onToggle }: { card: ReviewCard; hidden?: boolean; expanded: boolean; onToggle: () => void }) {
  const initial = (card.name.trim()[0] || 'G').toUpperCase();
  return (
    <article className="g-review-card">
      <div className="g-review-top">
        <span className="g-review-initial" aria-hidden="true">{initial}</span>
        <span>
          <strong>{card.name}</strong>
          {card.when ? <span className="g-review-when">{card.when}</span> : null}
        </span>
        <img className="g-review-mark" src="/shared/assets/google/google-g.svg" alt="" width="20" height="20" />
      </div>
      <Stars rating={card.rating} />
      <p className={expanded ? 'g-review-text is-open' : 'g-review-text'}>{card.text}</p>
      <button type="button" className="g-review-more" onClick={onToggle} tabIndex={hidden ? -1 : undefined}>
        {expanded ? 'Show less' : 'Read more'}
      </button>
      <p className="g-review-posted">
        <img src="/shared/assets/google/google-g.svg" alt="" width="14" height="14" />
        Posted on Google
      </p>
    </article>
  );
}

export function ReviewFeed({ cards, summary }: { cards: ReviewCard[]; summary?: Summary }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [touching, setTouching] = useState(false);
  const [focused, setFocused] = useState(false);
  const [openId, setOpenId] = useState('');
  const [wide, setWide] = useState(false);
  const [layoutReady, setLayoutReady] = useState(false);
  const loop = cards.length > 1;
  const paused = userPaused || hover || touching || focused || Boolean(openId);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1100px)');
    const sync = () => {
      setWide(media.matches);
      setLayoutReady(true);
    };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const phone = window.matchMedia('(max-width: 767px)').matches;
    if (!layoutReady || !loop || paused || reduce || phone || wide) return undefined;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const el = scroller.current;
      if (el) {
        const half = el.scrollWidth / 2;
        if (half > 0) {
          el.scrollLeft += (36 * (now - last)) / 1000;
          if (el.scrollLeft >= half) el.scrollLeft -= half;
        }
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loop, paused, wide, layoutReady]);

  if (!cards.length) return null;

  function nudge(direction: number) {
    const el = scroller.current;
    if (!el) return;
    setUserPaused(true);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const card = el.querySelector('.g-review-card');
    const step = card ? card.getBoundingClientRect().width + 16 : 356;
    el.scrollBy({ left: direction * step, behavior: reduce ? 'auto' : 'smooth' });
  }

  return (
    <div
      className={loop ? 'review-feed' : 'review-feed reviews-static'}
      data-paused={paused ? 'true' : 'false'}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      onTouchStart={() => setTouching(true)}
      onTouchEnd={() => setTouching(false)}
      onTouchCancel={() => setTouching(false)}
    >
      {summary ? (
        <div className="g-review-summary">
          <img src="/shared/assets/google/google-logo.svg" alt="Google" width="92" height="31" />
          <strong>{summary.rating}</strong>
          <Stars rating={Number(summary.rating) || 5} />
          <span>{summary.countLabel}</span>
          {summary.order === 'newest' ? <span>Most recent</span> : null}
          {summary.note ? <span>{summary.note}</span> : null}
          <a className="button" href={summary.mapsUrl}>{summary.linkLabel || 'See all reviews on Google'}</a>
        </div>
      ) : null}
      <div className="review-controls">
        <button type="button" className="review-arrow" aria-label="Previous reviews" onClick={() => nudge(-1)}>Previous</button>
        <button type="button" className="review-pause" aria-pressed={userPaused} onClick={() => setUserPaused(value => !value)}>
          {userPaused ? 'Play' : 'Pause'}
        </button>
        <button type="button" className="review-arrow" aria-label="Next reviews" onClick={() => nudge(1)}>Next</button>
      </div>
      <div className="review-scroller" ref={scroller}>
        <div className="review-set">
          {cards.map(card => (
            <Card
              key={card.id}
              card={card}
              expanded={openId === card.id}
              onToggle={() => setOpenId(current => current === card.id ? '' : card.id)}
            />
          ))}
        </div>
        {loop ? (
          <div className="review-set reviews-clone" aria-hidden="true" inert>
            {cards.map(card => (
              <Card key={card.id + '-clone'} card={card} hidden expanded={false} onToggle={() => undefined} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
