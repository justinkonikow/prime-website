'use client';

import { useEffect, useState } from 'react';
import { BOARD_CATALOG } from '../lib/board-catalog.mjs';
import { formatTypedPrice } from '../lib/search-widen.mjs';
import { listingTypeLabel } from '../lib/listing-type.mjs';
import { MAP_ATTRIBUTION, listingsInView, mapPins } from '../lib/map-search.mjs';
import { MapCanvas, type MapBounds } from './MapCanvas';

export type BoardCard = {
  id: string;
  address: string | null;
  city: string | null;
  listPrice: number | null;
  beds: number | null;
  baths: number | null;
  listOfficeName: string;
  status: string;
  photo: string;
  lat: number | null;
  lng: number | null;
};

export type BoardQuery = {
  area?: string;
  city?: string;
  community?: string;
  type?: string;
};

type Payload = {
  available: boolean;
  capped: boolean;
  count?: number;
  listings: BoardCard[];
  hasCoordinates: boolean;
};

const PAGE = 12;

function money(value: number | null) {
  if (value == null) return 'Price on request';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

function placeLine(card: BoardCard) {
  if (card.address) return card.address;
  if (card.city) return card.city;
  return 'Location on request';
}

function facts(card: BoardCard) {
  return [
    card.beds == null ? '' : card.beds + ' bd',
    card.baths == null ? '' : card.baths + ' ba',
  ].filter(Boolean).join(' · ');
}

export function AreaBoard({
  board,
  initial = null,
  countLabel = '',
}: {
  board: BoardQuery;
  initial?: Payload | null;
  countLabel?: string;
}) {
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [beds, setBeds] = useState('');
  const [type, setType] = useState(board.type || 'residential');
  const [payload, setPayload] = useState<Payload | null>(initial);
  const [shown, setShown] = useState(PAGE);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [selected, setSelected] = useState('');
  const [fitToken, setFitToken] = useState(0);

  useEffect(() => {
    if (!filtersOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFiltersOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filtersOpen]);

  useEffect(() => {
    if (initial) return undefined;
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (board.area) params.set('area', board.area);
    if (board.city) params.set('city', board.city);
    if (board.community) params.set('community', board.community);
    params.set('type', type || 'residential');
    if (minPrice) params.set('minPrice', minPrice.replace(/\D/g, ''));
    if (maxPrice) params.set('maxPrice', maxPrice.replace(/\D/g, ''));
    if (beds) params.set('beds', beds);
    fetch('/api/area-listings/?' + params.toString(), { signal: controller.signal })
      .then(response => response.json())
      .then(data => {
        const rows = Array.isArray(data.listings) ? data.listings : [];
        setPayload({
          available: Boolean(data.available),
          capped: Boolean(data.capped),
          count: Number.isInteger(data.count) ? data.count : rows.length,
          listings: rows,
          hasCoordinates: Boolean(data.hasCoordinates),
        });
        setShown(PAGE);
        setBounds(null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPayload({ available: false, capped: false, count: 0, listings: [], hasCoordinates: false });
      });
    return () => controller.abort();
  }, [board.area, board.city, board.community, type, minPrice, maxPrice, beds, initial]);

  const listings = payload?.listings || [];
  const reported = !payload ? null : Number.isInteger(payload.count) ? payload.count : listings.length;
  const inView = listingsInView(listings, bounds);
  const pins = mapPins(listings);
  const visible = inView.slice(0, shown);
  const disclaimer = BOARD_CATALOG.trreb_idx.disclaimer;
  const active = inView.find(card => card.id === selected && card.address) || inView.find(card => card.address && card.lat != null) || null;

  return (
    <div data-area-grid="true">
      {payload && countLabel && reported != null && reported > 0 && payload.available && !payload.capped ? (
        <p className="pilot-stat" data-listing-count="true"><strong>{reported.toLocaleString('en-CA')}</strong> {countLabel}</p>
      ) : null}
      <div className="area-filter-bar">
        <button type="button" className="area-filters-open" aria-expanded={filtersOpen} aria-controls="area-filters" onClick={() => setFiltersOpen(true)}>Filters</button>
        <span className="area-type-chip">{listingTypeLabel(type)}</span>
        <button type="button" className="search-view" aria-pressed={view === 'map'} onClick={() => setView(current => current === 'map' ? 'list' : 'map')}>{view === 'map' ? 'List' : 'Map'}</button>
        <a className="btn btn--secondary watch-search" href={'/alerts/' + ((board.area || board.city || board.community) ? '?area=' + encodeURIComponent(board.area || board.city || board.community || '') : '')}>Ask PRIME to watch this search</a>
      </div>
      {filtersOpen ? <button type="button" className="area-filters-backdrop" aria-label="Close filters" onClick={() => setFiltersOpen(false)} /> : null}
      <form id="area-filters" className={filtersOpen ? 'area-search is-open' : 'area-search'} action="#area-listings" onSubmit={event => event.preventDefault()} role={filtersOpen ? 'dialog' : undefined} aria-label={filtersOpen ? 'Filters' : undefined}>
        <label>Minimum price
          <input aria-label="Minimum price" inputMode="numeric" value={minPrice} onChange={event => setMinPrice(formatTypedPrice(event.target.value))} />
        </label>
        <label>Maximum price
          <input aria-label="Maximum price" inputMode="numeric" value={maxPrice} onChange={event => setMaxPrice(formatTypedPrice(event.target.value))} />
        </label>
        <label>Bedrooms
          <input aria-label="Minimum bedrooms" inputMode="numeric" value={beds} onChange={event => setBeds(event.target.value.replace(/\D/g, '').slice(0, 2))} />
        </label>
        <label>Type
          <select aria-label="Property type" value={type} onChange={event => setType(event.target.value)}>
            <option value="residential">Homes</option>
            <option value="waterfront">Waterfront</option>
            <option value="commercial">Commercial</option>
            <option value="land">Land</option>
          </select>
        </label>
        <button type="button" className="area-filters-close" onClick={() => setFiltersOpen(false)}>Show listings</button>
      </form>
      <div id="area-listings">
        {!payload ? (
          <div className="area-cards" aria-busy="true">
            <div className="area-card area-skeleton" />
            <div className="area-card area-skeleton" />
            <div className="area-card area-skeleton" />
          </div>
        ) : null}
        {payload && reported === 0 ? <p className="pilot-empty">{payload.available ? 'Nothing is listed in this search right now.' : 'Listings are not available in this search right now.'}</p> : null}
        {listings.length ? (
          <div className={view === 'map' ? 'search-split is-map' : 'search-split is-list'}>
            <div className="search-list">
              <div className="area-cards">
                {visible.map(card => (
                  <a className="area-card" data-listing-card="true" href={'/listings/' + card.id + '/'} key={card.id}>
                    {card.photo ? <img src={card.photo} alt="" /> : <span className="area-photo" aria-hidden="true" />}
                    <span className="area-card-body">
                      <strong>{money(card.listPrice)}</strong>
                      {facts(card) ? <span>{facts(card)}</span> : null}
                      <span>{placeLine(card)}</span>
                      <span>Listing brokerage: {card.listOfficeName}</span>
                      <span className="area-badge">{card.status || 'Active'}</span>
                    </span>
                  </a>
                ))}
              </div>
              {shown < inView.length ? <button type="button" className="button secondary" onClick={() => setShown(value => value + PAGE)}>Show more</button> : null}
              {payload?.capped ? <p className="pilot-note">A selection of current listings.</p> : null}
              <p className="area-attribution">Listing information is courtesy of the listing brokerage. The information is deemed reliable but is not guaranteed.</p>
            </div>
            <aside className="search-map" data-map-panel="true">
              <MapCanvas pins={pins} onBounds={setBounds} onSelect={setSelected} fitToken={fitToken} />
              <p className="search-map-note">{MAP_ATTRIBUTION}</p>
              <p className="search-map-note">{disclaimer}</p>
              {active ? (
                <article data-listing-card="true" data-map-card="true">
                  <p>{active.address}</p>
                  <p>Listing brokerage: {active.listOfficeName}</p>
                </article>
              ) : null}
              <div className="search-map-pins">
                {pins.map(pin => (
                  <button type="button" data-listing-card="true" data-map-pin={pin.id} key={pin.id} onClick={() => setSelected(pin.id)}>Listing brokerage: {pin.listOfficeName}</button>
                ))}
              </div>
              <button type="button" onClick={() => { setBounds(null); setFitToken(value => value + 1); }}>Show the whole area</button>
            </aside>
          </div>
        ) : null}
      </div>
    </div>
  );
}
