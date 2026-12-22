'use client';

import { useEffect, useRef, useState } from 'react';
import { WEBSITE_PHONE_TEL } from '../lib/site-config';

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={direction === 'left' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
    </svg>
  );
}

export function ListingGallery({ photos }: { photos: string[] }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const thumbStripRef = useRef<HTMLDivElement | null>(null);
  const count = photos.length;
  const prev = () => setIndex(current => (current + count - 1) % count);
  const next = () => setIndex(current => (current + 1) % count);
  useEffect(() => {
    if (count < 2) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setIndex(current => (current + count - 1) % count);
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setIndex(current => (current + 1) % count);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count]);
  useEffect(() => {
    const strip = thumbStripRef.current;
    const thumb = thumbRefs.current[index];
    if (!strip || !thumb) return;
    const left = thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2;
    strip.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [index]);
  if (!photos.length) return null;
  const onTouchEnd = (event: React.TouchEvent) => {
    if (touchX == null) return;
    const delta = event.changedTouches[0].clientX - touchX;
    if (delta > 40) prev();
    if (delta < -40) next();
    setTouchX(null);
  };
  return (
    <div className="listing-gallery" data-listing-card="true">
      <div
        className="listing-hero"
        onTouchStart={event => setTouchX(event.changedTouches[0].clientX)}
        onTouchEnd={onTouchEnd}
      >
        <button type="button" className="listing-hero-open" onClick={() => setOpen(true)} aria-label={'Open photo ' + (index + 1) + ' of ' + count}>
          <img src={photos[index]} alt="" />
        </button>
        {count > 1 ? (
          <button type="button" className="listing-nav listing-prev" onClick={prev} aria-label="Previous photo" title="Previous">
            <Chevron direction="left" />
          </button>
        ) : null}
        {count > 1 ? (
          <button type="button" className="listing-nav listing-next" onClick={next} aria-label="Next photo" title="Next">
            <Chevron direction="right" />
          </button>
        ) : null}
        <span className="listing-counter">{index + 1} / {count}</span>
      </div>
      {count > 1 ? (
        <div className="listing-thumbs" ref={thumbStripRef}>
          {photos.map((src, photoIndex) => (
            <button
              type="button"
              className="listing-thumb"
              key={src + '-' + photoIndex}
              ref={node => { thumbRefs.current[photoIndex] = node; }}
              aria-label={'Show photo ' + (photoIndex + 1)}
              aria-current={photoIndex === index}
              onClick={() => setIndex(photoIndex)}
            >
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      ) : null}
      {open ? (
        <div className="listing-lightbox" role="dialog" aria-modal="true" aria-label="Listing photos">
          <button type="button" className="listing-lightbox-close" onClick={() => setOpen(false)}>Close</button>
          {count > 1 ? (
            <button type="button" className="listing-lightbox-nav" onClick={prev} aria-label="Previous photo" title="Previous">
              <Chevron direction="left" />
            </button>
          ) : null}
          <img src={photos[index]} alt="" />
          {count > 1 ? (
            <button type="button" className="listing-lightbox-nav" onClick={next} aria-label="Next photo" title="Next">
              <Chevron direction="right" />
            </button>
          ) : null}
          <span>{index + 1} / {count}</span>
        </div>
      ) : null}
    </div>
  );
}

export function ListingMobileBar() {
  return (
    <nav className="listing-mobile-bar" aria-label="Listing actions">
      <a href="#ask-about">Book a showing</a>
      <a href="#ask-about">Ask a question</a>
      <a href={'tel:' + WEBSITE_PHONE_TEL}>Call</a>
    </nav>
  );
}
