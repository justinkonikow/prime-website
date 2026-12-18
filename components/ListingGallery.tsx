'use client';

import { useEffect, useState } from 'react';

export function ListingGallery({ photos }: { photos: string[] }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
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
        {count > 1 ? <button type="button" className="listing-nav listing-prev" onClick={prev} aria-label="Previous photo">Previous</button> : null}
        {count > 1 ? <button type="button" className="listing-nav listing-next" onClick={next} aria-label="Next photo">Next</button> : null}
        <span className="listing-counter">{index + 1} / {count}</span>
      </div>
      {count > 1 ? (
        <div className="listing-thumbs">
          {photos.map((src, photoIndex) => (
            <button type="button" key={src + photoIndex} aria-label={'Show photo ' + (photoIndex + 1)} aria-current={photoIndex === index} onClick={() => setIndex(photoIndex)}>
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      ) : null}
      {open ? (
        <div className="listing-lightbox" role="dialog" aria-modal="true" aria-label="Listing photos">
          <button type="button" className="listing-lightbox-close" onClick={() => setOpen(false)}>Close</button>
          {count > 1 ? <button type="button" onClick={prev}>Previous</button> : null}
          <img src={photos[index]} alt="" />
          {count > 1 ? <button type="button" onClick={next}>Next</button> : null}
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
      <a href="tel:+15194739992">Call</a>
    </nav>
  );
}
