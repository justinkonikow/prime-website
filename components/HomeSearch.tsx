'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

export function HomeSearch({ status, showValue = true }: { status: string; showValue?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<'search' | 'value'>('search');
  const [query, setQuery] = useState('');
  const [address, setAddress] = useState('');
  const go = (params: Record<string, string>) => {
    const search = new URLSearchParams(params);
    router.push('/listings?' + search.toString());
  };
  const openValue = (event: FormEvent) => {
    event.preventDefault();
    const next = new URLSearchParams();
    if (address.trim()) next.set('address', address.trim());
    router.push('/home-valuation/' + (next.toString() ? '?' + next.toString() : ''));
  };
  return (
    <div className="hc-search">
      {showValue ? (
        <div className="hero-mode" role="tablist" aria-label="Search or valuation">
          <button type="button" role="tab" aria-selected={mode === 'search'} onClick={() => setMode('search')}>Search homes</button>
          <button type="button" role="tab" aria-selected={mode === 'value'} onClick={() => setMode('value')}>What&apos;s my home worth?</button>
        </div>
      ) : null}
      {mode === 'value' && showValue ? (
        <form className="hc-search-row" onSubmit={openValue}>
          <div className="hc-search-input">
            <input aria-label="Property address" value={address} onChange={event => setAddress(event.target.value)} placeholder="Your home's address" />
          </div>
          <div className="hero-actions" data-cta-group="home-search">
            <button className="hc-search-btn btn btn--lg" type="submit" data-cta="primary" data-hero-primary="">What&apos;s my property worth?</button>
          </div>
        </form>
      ) : (
        <form className="hc-search-row" onSubmit={event => { event.preventDefault(); go({ q: query.trim() }); }}>
          <div className="hc-search-input">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="#39B2F8" strokeWidth="1.8" /><path d="M20 20l-3.5-3.5" stroke="#39B2F8" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <input aria-label="Search properties" value={query} onChange={event => setQuery(event.target.value)} placeholder="Address, city or postal code" />
          </div>
          <button className="hc-search-btn btn btn--lg" type="submit">Search →</button>
        </form>
      )}
      <div className="hc-search-meta">
        <span>{mode === 'value' && showValue ? 'Tell us the property. A PRIME specialist looks at what it could be worth.' : status}</span>
        {mode === 'search' || !showValue ? (
          <span className="map-search-links">
            <Link href="/listings/?view=map">Explore on Map</Link>
            <Link href="/listings/?view=map">Map Search</Link>
          </span>
        ) : null}
      </div>
    </div>
  );
}
