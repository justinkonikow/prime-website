'use client';

import { useEffect, useRef, useState } from 'react';
import { WEBSITE_PHONE_TEL } from '../lib/site-config';

function BarIcon({ name }: { name: 'calendar' | 'chat' | 'phone' | 'home' | 'search' }) {
  const paths: Record<string, string> = {
    calendar: 'M7 4v3M17 4v3M4 9h16M6 6h12a2 2 0 012 2v11H4V8a2 2 0 012-2z',
    chat: 'M5 6h14v9H8l-3 3V6z',
    phone: 'M7 3h3l1.5 4-2 1.5a12 12 0 006 6L17 13l4 1.5V18a2 2 0 01-2 2A16 16 0 015 5a2 2 0 012-2z',
    home: 'M4 11l8-7 8 7v9H4z',
    search: 'M11 5a6 6 0 100 12 6 6 0 000-12zM20 20l-3.5-3.5',
  };
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={paths[name]} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={direction === 'left' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
    </svg>
  );
}

export function ListingGallery({
  photos,
  status = 'For Sale',
  daysOnMarket = null,
  openHouse = false,
  openHouseLabel = '',
  mapHref = '',
}: {
  photos: string[];
  status?: string;
  daysOnMarket?: number | null;
  openHouse?: boolean;
  openHouseLabel?: string;
  mapHref?: string;
}) {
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
      if (event.key === 'Escape') setOpen(false);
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
  const openAt = (photoIndex: number) => {
    setIndex(photoIndex);
    setOpen(true);
  };
  const side = photos.slice(1, 5);
  return (
    <div className="listing-gallery" data-listing-card="true" data-listing-mosaic="true">
      <div className="listing-mosaic">
        <button type="button" className="listing-mosaic-hero listing-hero-open" onClick={() => openAt(0)} aria-label="Open photo 1 of listing">
          <img src={photos[0]} alt="" />
        </button>
        <div className="listing-mosaic-side">
          {side.map((src, photoIndex) => (
            <button type="button" className="listing-mosaic-tile listing-hero-open" key={src + '-' + photoIndex} onClick={() => openAt(photoIndex + 1)} aria-label={'Open photo ' + (photoIndex + 2)}>
              <img src={src} alt="" />
            </button>
          ))}
        </div>
        <div className="listing-mosaic-pills">
          <span>{status}</span>
          {daysOnMarket == null ? null : <span>{daysOnMarket} Days on Market</span>}
          {openHouse ? <span className="listing-open-house-badge">{openHouseLabel || 'Open House'}</span> : null}
        </div>
        {mapHref ? <a className="listing-map-overlay" href={mapHref}>View Listing In Full Map</a> : null}
        <button type="button" className="listing-all-photos" onClick={() => openAt(0)}>All {count} Photos</button>
      </div>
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
              key={src + '-thumb-' + photoIndex}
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
        <div className="listing-lightbox" role="dialog" aria-modal="true" aria-label="Listing photos" onTouchStart={event => setTouchX(event.changedTouches[0].clientX)} onTouchEnd={onTouchEnd}>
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

export function ListingMobileBar({ mode = 'active' }: { mode?: 'active' | 'sold' }) {
  return (
    <nav className="listing-mobile-bar" aria-label="Listing actions" data-mobile-bar="true">
      {mode === 'sold' ? <a href="/sellers/"><BarIcon name="home" />Get valuation</a> : <a href="#book-showing"><BarIcon name="calendar" />Book Tour</a>}
      {mode === 'sold' ? <a href="/sold/"><BarIcon name="search" />Sold search</a> : <a href="#ask-question"><BarIcon name="chat" />Ask</a>}
      <a href={'tel:' + WEBSITE_PHONE_TEL}><BarIcon name="phone" />Call</a>
    </nav>
  );
}
