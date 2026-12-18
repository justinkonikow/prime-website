'use client';

import { useEffect } from 'react';

const slides = [
  { src: '/images/homepage/asset-residential.jpg', label: 'Home', alt: 'Neighbourhood home exterior photographed by PRIME Media' },
  { src: '/images/homepage/asset-recreational.jpg', label: 'Waterfront', alt: 'Waterfront property at dusk photographed by PRIME Media' },
  { src: '/images/homepage/asset-farms.jpg', label: 'Farm', alt: 'Aerial view of rural acreage photographed by PRIME Media' },
  { src: '/images/homepage/asset-commercial.jpg', label: 'Commercial', alt: 'Commercial property photographed by PRIME Media' },
];

export function HeroSlides() {
  useEffect(() => {
    const hero = document.querySelector('.hc-hero');
    if (!hero) return undefined;
    let startX = 0;
    let startY = 0;
    function current() {
      const found = slides.findIndex((_, index) => (document.getElementById('hero-class-' + index) as HTMLInputElement | null)?.checked);
      return found < 0 ? 0 : found;
    }
    function select(next: number) {
      const input = document.getElementById('hero-class-' + ((next + slides.length) % slides.length)) as HTMLInputElement | null;
      if (input) input.checked = true;
    }
    function onStart(event: Event) {
      const touchEvent = event as TouchEvent;
      if (touchEvent.touches.length !== 1) return;
      const target = touchEvent.target;
      if (target instanceof Element && target.closest('input, textarea, select, a, button')) return;
      startX = touchEvent.touches[0].clientX;
      startY = touchEvent.touches[0].clientY;
    }
    function onEnd(event: Event) {
      const touchEvent = event as TouchEvent;
      if (!touchEvent.changedTouches.length) return;
      const dx = touchEvent.changedTouches[0].clientX - startX;
      const dy = touchEvent.changedTouches[0].clientY - startY;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
      select(current() + (dx < 0 ? 1 : -1));
    }
    hero.addEventListener('touchstart', onStart, { passive: true });
    hero.addEventListener('touchend', onEnd, { passive: true });
    return () => {
      hero.removeEventListener('touchstart', onStart);
      hero.removeEventListener('touchend', onEnd);
    };
  }, []);

  return (
    <>
      <div className="hc-hero-slides">
        {slides.map((slide, index) => (
          <img key={slide.src} className={'hc-hero-photo hc-hero-photo-' + index} src={slide.src} alt={slide.alt} />
        ))}
      </div>
      <div className="hero-indicator">
        <div className="hero-live-labels" aria-hidden="true">
          {slides.map((slide, index) => (
            <span className={'hero-live-label hero-live-label-' + index} key={slide.label}>{slide.label}</span>
          ))}
        </div>
        <div className="hero-dots" role="group" aria-label="Preview a property class">
          {slides.map((slide, index) => (
            <span key={slide.label}>
              <input className="hero-dot-input" type="radio" name="hero-class" id={'hero-class-' + index} />
              <label className={'hero-dot hero-dot-' + index} htmlFor={'hero-class-' + index}>{slide.label}</label>
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
