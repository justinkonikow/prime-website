'use client';

import { useEffect, useState } from 'react';
import { listingTypeLabel } from '../lib/listing-type.mjs';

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
}: {
  board: BoardQuery;
  initial?: Payload | null;
}) {
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [beds, setBeds] = useState('');
  const [type, setType] = useState(board.type || 'residential');
  const [payload, setPayload] = useState<Payload | null>(initial);
  const [shown, setShown] = useState(PAGE);
  const [view, setView] = useState<'grid' | 'map'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);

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
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (beds) params.set('beds', beds);
    fetch('/api/area-listings/?' + params.toString(), { signal: controller.signal })
      .then(response => response.json())
      .then(data => {
        setPayload({
          available: Boolean(data.available),
          capped: Boolean(data.capped),
          listings: Array.isArray(data.listings) ? data.listings : [],
          hasCoordinates: Boolean(data.hasCoordinates),
        });
        setShown(PAGE);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPayload({ available: false, capped: false, listings: [], hasCoordinates: false });
      });
    return () => controller.abort();
  }, [board.area, board.city, board.community, type, minPrice, maxPrice, beds, initial]);

  const listings = payload?.listings || [];
  const visible = listings.slice(0, shown);
  const mapReady = Boolean(payload?.hasCoordinates);
  const lats = visible.map(card => card.lat).filter((value): value is number => value != null);
  const lngs = visible.map(card => card.lng).filter((value): value is number => value != null);
  const latMin = Math.min(...lats);
  const latMax = Math.max(...lats);
  const lngMin = Math.min(...lngs);
  const lngMax = Math.max(...lngs);

  return (
    <div data-area-grid="true">
      <div className="area-filter-bar">
        <button type="button" className="area-filters-open" aria-expanded={filtersOpen} aria-controls="area-filters" onClick={() => setFiltersOpen(true)}>Filters</button>
        <span className="area-type-chip">{listingTypeLabel(type)}</span>
      </div>
      {filtersOpen ? <button type="button" className="area-filters-backdrop" aria-label="Close filters" onClick={() => setFiltersOpen(false)} /> : null}
      <form id="area-filters" className={filtersOpen ? 'area-search is-open' : 'area-search'} action="#area-listings" onSubmit={event => event.preventDefault()} role={filtersOpen ? 'dialog' : undefined} aria-label={filtersOpen ? 'Filters' : undefined}>
        <label>Minimum price
          <input aria-label="Minimum price" inputMode="numeric" value={minPrice} onChange={event => setMinPrice(event.target.value.replace(/\D/g, '').slice(0, 12))} />
        </label>
        <label>Maximum price
          <input aria-label="Maximum price" inputMode="numeric" value={maxPrice} onChange={event => setMaxPrice(event.target.value.replace(/\D/g, '').slice(0, 12))} />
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
        {!payload ? <p role="status">Listings load here.</p> : null}
        {payload && !listings.length ? <p className="pilot-empty">{payload.available ? 'Nothing is listed in this search right now.' : 'Listings are not available in this search right now.'}</p> : null}
        {listings.length ? (
          <>
            {mapReady ? (
              <div className="area-view" role="group" aria-label="Listing view">
                <button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')}>Grid</button>
                <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>Map</button>
              </div>
            ) : null}
            {view === 'map' && mapReady ? (
              <div className="area-map" aria-label="Map of listings">
                {visible.filter(card => card.lat != null && card.lng != null).map(card => {
                  const x = lngMax === lngMin ? 50 : ((card.lng as number) - lngMin) / (lngMax - lngMin) * 100;
                  const y = latMax === latMin ? 50 : (latMax - (card.lat as number)) / (latMax - latMin) * 100;
                  return <a className="area-pin" href={'/listings/' + card.id + '/'} key={card.id} style={{ left: x + '%', top: y + '%' }} aria-label="Open listing" />;
                })}
              </div>
            ) : (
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
            )}
            {shown < listings.length ? <button type="button" className="button secondary" onClick={() => setShown(value => value + PAGE)}>Show more</button> : null}
            {payload?.capped ? <p className="pilot-note">A selection of current listings.</p> : null}
            <p className="area-attribution">Listing information is courtesy of the listing brokerage. The information is deemed reliable but is not guaranteed.</p>
          </>
        ) : null}
      </div>
    </div>
  );
}
