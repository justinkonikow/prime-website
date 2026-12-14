'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function HomeSearch({ status }: { status: string }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const go = (params: Record<string, string>) => {
    const search = new URLSearchParams(params);
    router.push('/listings?' + search.toString());
  };
  return (
    <div className="hc-search">
      <form className="hc-search-row" onSubmit={event => { event.preventDefault(); go({ q: query.trim() }); }}>
        <div className="hc-search-input">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="#39B2F8" strokeWidth="1.8" /><path d="M20 20l-3.5-3.5" stroke="#39B2F8" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <input aria-label="Search properties" value={query} onChange={event => setQuery(event.target.value)} placeholder="Address, city or postal code" />
        </div>
        <button className="hc-search-btn" type="submit">Search →</button>
      </form>
      <div className="hero-actions" data-cta-group="home-search">
        <Link data-cta="secondary" className="button" href="/home-valuation/">What&apos;s my property worth?</Link>
      </div>
      <p>Or call <a href="tel:+15194739992">Call 519 473 9992</a>. Matching listings are an <Link href="/alerts/">email request</Link>, not an automated alert.</p>
      <div className="hc-chips">
        <span>Try</span>
        <button className="hc-chip warm" type="button" onClick={() => go({ city: 'London', asset: 'residential' })}>London homes</button>
        <button className="hc-chip" type="button" onClick={() => go({ city: 'Grand Bend' })}>Grand Bend area</button>
        <button className="hc-chip" type="button" onClick={() => go({ city: 'Lucan', asset: 'residential' })}>Lucan homes</button>
      </div>
      <div className="hc-search-meta">
        <span>{status}</span>
      </div>
    </div>
  );
}
