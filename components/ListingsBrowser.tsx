'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SaveSearch } from './SaveSearch';
import { formatTypedPrice, widenNote, widenSearch } from '../lib/search-widen.mjs';
import { MAP_ATTRIBUTION, mapPins } from '../lib/map-search.mjs';
import { MapCanvas, type MapBounds } from './MapCanvas';

const PAGE_SIZE = 12;

const CITIES = ['All', 'London', 'Grand Bend', 'Bayfield', 'Exeter', 'Ilderton', 'Lucan', 'Ailsa Craig', 'Sarnia', 'St. Marys', 'St. Thomas', 'Chatham-Kent', 'Woodstock', 'Tillsonburg', 'Norfolk County', 'Oxford County', 'Perth County'];

export type ActiveCard = {
  id: string;
  address: string | null;
  city: string | null;
  listPrice: number | null;
  beds: number | null;
  baths: number | null;
  propertyType: string | null;
  transactionType?: string | null;
  listOfficeName: string;
  listAgentName: string | null;
  lat?: number | null;
  lng?: number | null;
};

export type ActiveFeed = {
  available: boolean;
  live: boolean;
  count: number;
  listings: ActiveCard[];
  error: string | null;
  capped: boolean;
  reason: string;
};

function money(value: number | null, transactionType?: string | null) {
  if (value == null) return 'Price not reported';
  const formatted = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
  return transactionType === 'For Lease' || transactionType === 'For Sale or Lease' ? formatted + '/mo' : formatted;
}

function leaseLabel(transactionType?: string | null) {
  return transactionType === 'For Lease' || transactionType === 'For Sale or Lease' ? 'For Lease' : null;
}

function RowThumb({ id }: { id: string }) {
  const [src, setSrc] = useState('');
  const ref = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      fetch('/api/listing-photo/?key=' + encodeURIComponent(id))
        .then(response => (response.ok ? response.json() : null))
        .then(data => {
          if (data && typeof data.photo === 'string' && data.photo.startsWith('https://')) setSrc(data.photo);
        })
        .catch(() => {});
    }, { rootMargin: '240px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [id]);
  return <span className="result-thumb" ref={ref}>{src ? <img src={src} alt="" loading="lazy" /> : null}</span>;
}

export function ListingsBrowser({ initial, feed, action = '/listings/' }: { initial: Record<string, string>; feed: ActiveFeed; action?: string }) {
  const asset = initial.asset || 'residential';
  const transaction = initial.transaction || 'sale';
  const offFeed = asset === 'recreational';
  const landing = '/waterfront/';
  const [minPrice, setMinPrice] = useState(formatTypedPrice(initial.minPrice || ''));
  const [maxPrice, setMaxPrice] = useState(formatTypedPrice(initial.maxPrice || ''));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState('newest');
  const [shown, setShown] = useState(PAGE_SIZE);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [, setBounds] = useState<MapBounds | null>(null);
  const backQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(initial)) {
    if (value) backQuery.set(key, value);
  }
  const returnPath = action + (backQuery.toString() ? '?' + backQuery.toString() : '');
  const sorted = [...feed.listings].sort((left, right) => {
    if (sort === 'price-asc') return (left.listPrice ?? Number.POSITIVE_INFINITY) - (right.listPrice ?? Number.POSITIVE_INFINITY);
    if (sort === 'price-desc') return (right.listPrice ?? Number.NEGATIVE_INFINITY) - (left.listPrice ?? Number.NEGATIVE_INFINITY);
    return 0;
  });
  const visible = sorted.slice(0, shown);
  const pins = mapPins(sorted.map(row => ({ id: row.id, lat: row.lat ?? null, lng: row.lng ?? null, address: row.address, listOfficeName: row.listOfficeName })));
  const watchArea = initial.city && initial.city !== 'All' ? initial.city : (initial.q || '');
  const watchHref = '/alerts/' + (watchArea ? '?area=' + encodeURIComponent(watchArea) : '');
  const criteria = [
    initial.q ? 'Search: ' + initial.q : '',
    initial.city && initial.city !== 'All' ? 'City: ' + initial.city : '',
    minPrice ? 'Min price: ' + minPrice : '',
    maxPrice ? 'Max price: ' + maxPrice : '',
    initial.beds ? 'Beds: ' + initial.beds : '',
    initial.baths ? 'Baths: ' + initial.baths : '',
    'Asset: ' + asset,
    'Transaction: ' + transaction,
  ].filter(Boolean).join('. ');
  const recovery = widenSearch(initial);
  const arrived = widenNote(initial.w || '', initial);
  const widen = new URLSearchParams();
  if (initial.q) widen.set('q', initial.q);
  widen.set('asset', 'residential');
  widen.set('transaction', 'sale');

  return (
    <>
      <div className="filter-tools">
      <form className="search-line" action={action} method="get">
        <label className="grow">Search properties
          <input aria-label="Search listings" name="q" defaultValue={initial.q || ''} placeholder="Address, city or postal code" />
        </label>
        <button type="button" className="btn btn--secondary listings-filters-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(value => !value)}>Filters</button>
        <label>Sort
          <select aria-label="Sort listings" value={sort} onChange={event => { setSort(event.target.value); setShown(PAGE_SIZE); }}>
            <option value="newest">Newest</option>
            <option value="price-asc">Price, low to high</option>
            <option value="price-desc">Price, high to low</option>
          </select>
        </label>
        <button type="button" className="search-view" aria-pressed={view === 'map'} onClick={() => setView(current => current === 'map' ? 'list' : 'map')}>{view === 'map' ? 'List' : 'Map'}</button>
        <button className="btn btn--primary" type="submit">Search</button>
        <div className={filtersOpen ? 'listings-filter-panel is-open' : 'listings-filter-panel'}>
        <label>City
          <select aria-label="City / municipality / county" name="city" defaultValue={initial.city || 'All'}>
            {CITIES.map(city => <option key={city}>{city}</option>)}
          </select>
        </label>
        <label>Asset type
          <select aria-label="Asset type" name="asset" defaultValue={asset}>
            <option value="all">All</option>
            <option value="residential">Residential</option>
            <option value="commercial">Commercial</option>
            <option value="farm">Farm & Land</option>
            <option value="recreational">Waterfront</option>
          </select>
        </label>
        <label>Sale or lease
          <select aria-label="Sale or lease" name="transaction" defaultValue={transaction}>
            <option value="all">All</option>
            <option value="sale">For Sale</option>
            <option value="lease">Lease</option>
          </select>
        </label>
        <label>Minimum price<input aria-label="Minimum price" name="minPrice" inputMode="numeric" value={minPrice} onChange={event => setMinPrice(formatTypedPrice(event.target.value))} /></label>
        <label>Maximum price<input aria-label="Maximum price" name="maxPrice" inputMode="numeric" value={maxPrice} onChange={event => setMaxPrice(formatTypedPrice(event.target.value))} /></label>
        <label>Minimum bedrooms<input aria-label="Minimum bedrooms" name="beds" inputMode="numeric" defaultValue={initial.beds || ''} /></label>
        <label>Minimum bathrooms<input aria-label="Minimum bathrooms" name="baths" inputMode="numeric" defaultValue={initial.baths || ''} /></label>
        </div>
      </form>
      <Link className="btn btn--secondary watch-search" href={watchHref}>Ask PRIME to watch this search</Link>
      </div>
      <p>{asset === 'all' || transaction === 'all' ? 'This search can include residential, commercial, farm, land, and lease listings.' : 'This page shows active listings for the asset type and sale or lease choice you selected.'}</p>
      {arrived ? <p role="status">{arrived}</p> : null}
      {offFeed ? (
        <div role="status" className="notice">
          <h2>We kept this search as you set it.</h2>
          <p>Waterfront searches stay on their own page. Other asset types can be searched here.</p>
          <p><Link href={landing}>Continue to the specialist page</Link></p>
          <p><Link href={'/listings/?' + widen.toString()}>Show residential listings instead</Link></p>
          <SaveSearch sourcePage="/listings/" assetClass="waterfront" area={initial.city && initial.city !== 'All' ? initial.city : ''} criteria={criteria} buttonLabel="Ask PRIME to watch this" />
        </div>
      ) : feed.live ? (
        <div>
          <p data-listing-count="true">{feed.capped ? 'Showing current listings from Ontario brokerages. Results are limited to 100 listings. Create a free account to see recently sold prices.' : <>Showing current listings from Ontario brokerages. <strong>{feed.count.toLocaleString('en-CA')}</strong> {asset === 'residential' && transaction === 'sale' ? 'active residential listing' : 'active listing'}{feed.count === 1 ? '' : 's'} in this search. Create a free account to see recently sold prices.</>}</p>
          <div className={view === 'map' ? 'search-split is-map' : 'search-split is-list'}>
            <div className="search-list">
          {visible.map(listing => (
            <article key={listing.id} className="result-row" data-listing-card="true">
              <RowThumb id={listing.id} />
              <div>
                <p className="sold-price">{money(listing.listPrice, listing.transactionType)}</p>
                <p><Link href={'/listings/' + listing.id + '/' + '?from=' + encodeURIComponent(returnPath)}>{listing.address || 'Address withheld by the seller'}</Link></p>
                <p>Listing brokerage: {listing.listOfficeName}</p>
                <p>{[listing.city, listing.beds == null ? null : listing.beds + ' bd', listing.baths == null ? null : listing.baths + ' ba', listing.propertyType, leaseLabel(listing.transactionType)].filter(Boolean).join(' · ')}</p>
              </div>
            </article>
          ))}
          {shown < sorted.length ? <button type="button" className="button secondary" onClick={() => setShown(value => value + PAGE_SIZE)}>Show more</button> : null}
            </div>
            <aside className="search-map" data-map-panel="true">
              <MapCanvas pins={pins} onBounds={setBounds} onSelect={() => {}} fitToken={0} />
              <p className="search-map-note">{MAP_ATTRIBUTION}</p>
            </aside>
          </div>
        </div>
      ) : (
        <div role="alert" className="notice">
          <h2>{!feed.available ? 'Active listings are unavailable.' : recovery.addressMiss ? 'No exact address match' : 'No active listings in this search.'}</h2>
          <p>{feed.available ? (recovery.note || 'Choose a wider search below.') : (feed.error || 'This page is not showing sample listings.')}</p>
          {feed.available && recovery.suggestion ? <p>Did you mean {recovery.suggestion}?</p> : null}
          {feed.available ? (
            <>
              <p>{recovery.contact ? <Link href={recovery.href}>Ask the PRIME team to search with you</Link> : <Link href={recovery.href}>Widen this search</Link>}</p>
              <SaveSearch sourcePage="/listings/" area={initial.city && initial.city !== 'All' ? initial.city : ''} criteria={criteria || 'Active residential listings'} buttonLabel="Ask PRIME to watch this" />
            </>
          ) : null}
        </div>
      )}
    </>
  );
}
