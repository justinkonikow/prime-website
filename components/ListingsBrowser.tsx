'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SaveSearch } from './SaveSearch';
import { formatTypedPrice, widenNote, widenSearch } from '../lib/search-widen.mjs';
import { MAP_ATTRIBUTION, mapPins, readSavedMapView } from '../lib/map-search.mjs';
import { MapCanvas, type MapBounds, type MapView } from './MapCanvas';
import { ListingCard, SaveHeart } from './ListingCard';
import { BATH_OPTIONS, BED_OPTIONS, FilterChoice, FilterSheetHead } from './FilterChoice';
import { listingCardAttribution } from '../lib/listing-attribution.mjs';
import { listingOpenHouseLine } from '../lib/open-house.mjs';
import { resolveListingsCity } from '../lib/listing-search.mjs';
import { SEARCH_FILTER_KEYS, soldSearchHref } from '../lib/listing-filters.mjs';

const PAGE_SIZE = 12;

const CITIES = ['All Ontario', 'London', 'Grand Bend', 'Bayfield', 'Exeter', 'Ilderton', 'Lucan', 'Ailsa Craig', 'Sarnia', 'St. Marys', 'St. Thomas', 'Chatham-Kent', 'Woodstock', 'Tillsonburg', 'Norfolk County', 'Oxford County', 'Perth County'];

export type ActiveCard = {
  id: string;
  listingId?: string | null;
  address: string | null;
  city: string | null;
  listPrice: number | null;
  beds: number | null;
  baths: number | null;
  propertyType: string | null;
  propertySubType?: string | null;
  transactionType?: string | null;
  listOfficeName: string;
  listAgentName: string | null;
  lat?: number | null;
  lng?: number | null;
  photo?: string | null;
  status?: string | null;
  daysOnMarket?: number | null;
  buildingAreaTotal?: number | null;
  livingAreaRange?: string | null;
  garageSpaces?: number | null;
  parkingTotal?: number | null;
  basement?: string | null;
  openHouse?: boolean;
  openHouses?: Array<{ date: string; start: string; end: string }>;
  waterfront?: string | null;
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

function PreviewPhoto({ id, photo }: { id: string; photo?: string | null }) {
  const [src, setSrc] = useState(photo && photo.startsWith('https://') ? photo : '');
  useEffect(() => {
    if (src) return undefined;
    let cancelled = false;
    fetch('/api/listing-photo/?key=' + encodeURIComponent(id))
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        if (!cancelled && data && typeof data.photo === 'string' && data.photo.startsWith('https://')) setSrc(data.photo);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [id, src]);
  if (!src && photo && photo.startsWith('/')) return <img src={photo} alt="" />;
  return src ? <img src={src} alt="" /> : <span className="map-preview-photo" aria-hidden="true" />;
}

function filterParams(initial: Record<string, string>, view: 'list' | 'map', viewport: MapView | null, bounds: MapBounds | null) {
  const params = new URLSearchParams();
  for (const key of ['q', 'city', 'asset', 'transaction', 'minPrice', 'maxPrice', 'beds', 'baths', ...SEARCH_FILTER_KEYS]) {
    if (initial[key]) params.set(key, initial[key]);
  }
  params.set('view', view);
  if (viewport) {
    params.set('mapLat', viewport.lat.toFixed(5));
    params.set('mapLng', viewport.lng.toFixed(5));
    params.set('mapZoom', viewport.zoom.toFixed(2));
  }
  if (bounds) {
    params.set('north', bounds.north.toFixed(5));
    params.set('south', bounds.south.toFixed(5));
    params.set('east', bounds.east.toFixed(5));
    params.set('west', bounds.west.toFixed(5));
  }
  return params;
}

function writeUrl(action: string, params: URLSearchParams) {
  if (typeof window === 'undefined') return;
  const next = action + (params.toString() ? '?' + params.toString() : '');
  window.history.replaceState(null, '', next);
}

export function ListingsBrowser({ initial, feed, action = '/listings/', primeOnly = false }: { initial: Record<string, string>; feed: ActiveFeed; action?: string; primeOnly?: boolean }) {
  const asset = initial.asset || 'residential';
  const transaction = initial.transaction || 'sale';
  const offFeed = asset === 'recreational';
  const landing = '/waterfront/';
  const [minPrice, setMinPrice] = useState(formatTypedPrice(initial.minPrice || ''));
  const [maxPrice, setMaxPrice] = useState(formatTypedPrice(initial.maxPrice || ''));
  const [query, setQuery] = useState(initial.q || '');
  const [beds, setBeds] = useState(initial.beds || '');
  const [baths, setBaths] = useState(initial.baths || '');
  const [assetChoice, setAssetChoice] = useState(asset);
  const [openHouses, setOpenHouses] = useState(initial.openHouses === '1');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [sort, setSort] = useState(initial.sort || 'newest');
  const [shown, setShown] = useState(PAGE_SIZE);
  const [view, setView] = useState<'list' | 'map'>(initial.view === 'map' ? 'map' : 'list');
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [viewport, setViewport] = useState<MapView | null>(readSavedMapView(initial));
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [areaReady, setAreaReady] = useState(false);
  const [areaPending, setAreaPending] = useState(false);
  const [feedState, setFeedState] = useState(feed);
  const viewportRef = useRef(viewport);
  const viewRef = useRef(view);
  viewportRef.current = viewport;
  viewRef.current = view;
  useEffect(() => { setFeedState(feed); }, [feed]);
  useEffect(() => {
    if (!filtersOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFiltersOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filtersOpen]);
  const savedView = readSavedMapView(initial);
  const placeFilter = Boolean((initial.city && initial.city !== 'All' && initial.city !== 'All Ontario') || initial.q);
  const backQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(initial)) {
    if (value) backQuery.set(key, value);
  }
  const returnPath = action + (backQuery.toString() ? '?' + backQuery.toString() : '');
  const sorted = [...feedState.listings].sort((left, right) => {
    if (sort === 'price-asc') return (left.listPrice ?? Number.POSITIVE_INFINITY) - (right.listPrice ?? Number.POSITIVE_INFINITY);
    if (sort === 'price-desc') return (right.listPrice ?? Number.NEGATIVE_INFINITY) - (left.listPrice ?? Number.NEGATIVE_INFINITY);
    if (sort === 'dom') return (left.daysOnMarket ?? Number.POSITIVE_INFINITY) - (right.daysOnMarket ?? Number.POSITIVE_INFINITY);
    if (sort === 'sqft') return (right.buildingAreaTotal ?? Number.NEGATIVE_INFINITY) - (left.buildingAreaTotal ?? Number.NEGATIVE_INFINITY);
    return 0;
  });
  const visible = sorted.slice(0, shown);
  const pins = mapPins(sorted.map(row => ({ id: row.id, lat: row.lat ?? null, lng: row.lng ?? null, address: row.address, listOfficeName: row.listOfficeName, listPrice: row.listPrice })));
  const preview = previewId ? sorted.find(row => row.id === previewId) || null : null;
  const watchArea = initial.city && initial.city !== 'All' && initial.city !== 'All Ontario' ? initial.city : (initial.q || '');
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
  const clearHref = action;
  const soldHref = soldSearchHref(initial);
  const activeFilters = [
    initial.q ? { key: 'q', label: 'Search: "' + initial.q + '"' } : null,
    initial.city && initial.city !== 'All' && initial.city !== 'All Ontario' ? { key: 'city', label: 'City: ' + initial.city } : null,
    initial.minPrice ? { key: 'minPrice', label: 'Min price: ' + initial.minPrice } : null,
    initial.maxPrice ? { key: 'maxPrice', label: 'Max price: ' + initial.maxPrice } : null,
    initial.beds ? { key: 'beds', label: 'Beds: ' + initial.beds } : null,
    initial.baths ? { key: 'baths', label: 'Baths: ' + initial.baths } : null,
    initial.subtype ? { key: 'subtype', label: 'Subtype: ' + initial.subtype } : null,
    initial.dom ? { key: 'dom', label: initial.dom === '30' ? '30+ days' : initial.dom + ' days' } : null,
    initial.minSqft ? { key: 'minSqft', label: 'Min sqft: ' + initial.minSqft } : null,
    initial.parking ? { key: 'parking', label: 'Parking: ' + initial.parking + '+' } : null,
    initial.basement ? { key: 'basement', label: 'Basement: ' + initial.basement } : null,
    initial.openHouses ? { key: 'openHouses', label: 'Open houses' } : null,
  ].filter(Boolean) as { key: string; label: string }[];
  function withoutFilter(key: string) {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(initial)) {
      if (!value || name === key || name === 'w' || name === 'was') continue;
      if (name === 'city' && value === 'All') continue;
      params.set(name, value);
    }
    if (key === 'city' && action === '/listings/') params.set('city', 'All Ontario');
    const query = params.toString();
    return action + (query ? '?' + query : '');
  }

  function chooseView(next: 'list' | 'map') {
    setView(next);
    if (next === 'list') setPreviewId(null);
    if (next === 'map') setFiltersOpen(false);
    writeUrl(action, filterParams(initial, next, viewportRef.current, areaBoundsFrom(initial)));
  }

  function closePreview() {
    setPreviewId(null);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, value] of data.entries()) {
      const text = String(value).trim();
      if (!text) continue;
      if (key === 'city' && text === 'All') continue;
      params.set(key, text);
    }
    const nextCity = resolveListingsCity({ q: params.get('q') || '', city: params.get('city') || '' });
    if (nextCity && nextCity !== 'All') params.set('city', nextCity);
    else params.delete('city');
    window.location.assign(action + (params.toString() ? '?' + params.toString() : ''));
  }

  async function searchThisArea() {
    if (!bounds) return;
    setAreaPending(true);
    const params = filterParams(initial, 'map', viewportRef.current, bounds);
    params.set('city', 'All Ontario');
    if (action !== '/listings/') {
      window.location.assign(action + '?' + params.toString());
      return;
    }
    try {
      const response = await fetch('/api/listings/?' + params.toString());
      const data = response.ok ? await response.json() : null;
      if (data && Array.isArray(data.listings)) {
        setFeedState({
          available: Boolean(data.available),
          live: Boolean(data.live),
          count: Number(data.count) || 0,
          listings: data.listings,
          error: typeof data.error === 'string' ? data.error : null,
          capped: Boolean(data.capped),
          reason: typeof data.reason === 'string' ? data.reason : '',
        });
        setShown(PAGE_SIZE);
        writeUrl(action, params);
      }
    } catch {
      setAreaReady(true);
    } finally {
      setAreaPending(false);
      setAreaReady(false);
    }
  }

  return (
    <div className={view === 'map' ? 'listings-browser is-map' : 'listings-browser'} data-listings-view={view}>
      <div className="filter-tools">
      <form className="search-line listings-filters" action={action} method="get" onSubmit={submitSearch}>
        <div className="listings-search-row">
        <label className="grow luxury-search">
          <span className="sr-only">Search</span>
          <svg className="luxury-search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7" /><path d="M20 20l-3.4-3.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          <input aria-label="Search listings" name="q" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search city, street, or MLS..." />
          {query ? <button type="button" className="luxury-search-clear" aria-label="Clear search" onClick={() => setQuery('')}>×</button> : null}
          <button className="luxury-search-submit" type="submit" aria-label="Search"><span className="sr-only">Search</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7" /><path d="M20 20l-3.4-3.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg></button>
        </label>
        </div>
        <div className="listings-map-tools">
          <button type="button" className="btn btn--secondary listings-filters-toggle" aria-expanded={filtersOpen} aria-controls="listings-filter-panel" onClick={() => setFiltersOpen(value => !value)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M8 14v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
            Filters{activeFilters.length ? <span className="listings-filter-count">{activeFilters.length}</span> : null}
          </button>
          <label className="listings-sort-inline">Sort
            <select aria-label="Sort listings" value={sort} onChange={event => { setSort(event.target.value); setShown(PAGE_SIZE); }}>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="dom">Days on Market</option>
              <option value="sqft">Largest Sqft</option>
            </select>
          </label>
          <div className="view-toggle map-view-toggle" role="group" aria-label="Results view">
            <button type="button" aria-pressed={view === 'list'} onClick={() => chooseView('list')}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>List</button>
            <button type="button" aria-pressed={view === 'map'} onClick={() => chooseView('map')}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 4l6 2 5-2v16l-5 2-6-2-5 2V6l5-2z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>Map</button>
          </div>
        </div>
        <div className="listings-quick-chips" aria-label="Quick filters">
          <button type="button" onClick={() => setFiltersOpen(true)}>Price</button>
          <button type="button" onClick={() => setFiltersOpen(true)}>Beds</button>
          <button type="button" onClick={() => setFiltersOpen(true)}>Type</button>
          <span aria-current="page">Sale</span>
          <Link href={soldHref}>Sold</Link>
        </div>
        {filtersOpen ? <button type="button" className="listings-filters-backdrop" aria-label="Close filters" onClick={() => setFiltersOpen(false)} /> : null}
        <div id="listings-filter-panel" className={filtersOpen ? 'listings-filter-panel is-open' : 'listings-filter-panel'} data-filter-drawer="true">
        <FilterSheetHead onClose={() => setFiltersOpen(false)} />
        <div className="listings-filter-scroll">
        <label className="listings-sort-sheet">Sort
          <select aria-label="Sort listings in filters" value={sort} onChange={event => { setSort(event.target.value); setShown(PAGE_SIZE); }}>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="dom">Days on Market</option>
            <option value="sqft">Largest Sqft</option>
          </select>
        </label>
        <label>City
          <select aria-label="City / municipality / county" name="city" defaultValue={initial.city && initial.city !== 'All' ? initial.city : (primeOnly ? 'All Ontario' : 'London')}>
            {CITIES.map(city => <option key={city}>{city}</option>)}
          </select>
        </label>
        <label>Price
          <span className="listings-price-pair">
            <input aria-label="Minimum price" name="minPrice" inputMode="numeric" placeholder="Min" value={minPrice} onChange={event => setMinPrice(formatTypedPrice(event.target.value))} />
            <input aria-label="Maximum price" name="maxPrice" inputMode="numeric" placeholder="Max" value={maxPrice} onChange={event => setMaxPrice(formatTypedPrice(event.target.value))} />
          </span>
        </label>
        <div className="filter-price-presets" aria-label="Price presets">
          {[['', 'Any'], ['500000', 'Under $500k'], ['750000', 'Under $750k'], ['1000000', 'Under $1M'], ['1500000', 'Under $1.5M']].map(([value, label]) => (
            <button key={label} type="button" className={maxPrice.replace(/\D/g, '') === value ? 'filter-pill is-active' : 'filter-pill'} aria-pressed={maxPrice.replace(/\D/g, '') === value} onClick={() => setMaxPrice(value ? formatTypedPrice(value) : '')}>{label}</button>
          ))}
        </div>
        <FilterChoice legend="Beds" name="beds" ariaLabel="Minimum bedrooms" value={beds} options={BED_OPTIONS} onChange={setBeds} />
        <FilterChoice legend="Baths" name="baths" ariaLabel="Minimum bathrooms" value={baths} options={BATH_OPTIONS} onChange={setBaths} />
        <FilterChoice legend="Property type" name="asset" ariaLabel="Property type" value={assetChoice} options={[{ value: 'all', label: 'All' }, { value: 'residential', label: 'Residential' }, { value: 'commercial', label: 'Commercial' }, { value: 'farm', label: 'Farm & Land' }, { value: 'recreational', label: 'Waterfront' }]} onChange={setAssetChoice} />
        <button type="button" className="btn btn--secondary listings-more-toggle" aria-expanded={moreOpen} aria-controls="listings-more-filters" onClick={() => setMoreOpen(value => !value)}>More Filters</button>
        <div id="listings-more-filters" className={moreOpen || filtersOpen ? 'listings-more-filters is-open' : 'listings-more-filters'} data-more-filters="true">
        <label>Property subtype
          <select aria-label="Property subtype" name="subtype" defaultValue={initial.subtype || ''}>
            <option value="">Any</option>
            <option value="detached">Detached</option>
            <option value="semi-detached">Semi-Detached</option>
            <option value="townhouse">Townhouse</option>
            <option value="condo">Condo</option>
            <option value="vacant-land">Vacant Land</option>
            <option value="farm-rural">Farm/Rural</option>
            <option value="commercial">Commercial</option>
          </select>
        </label>
        <label>Days on market
          <select aria-label="Days on market" name="dom" defaultValue={initial.dom || ''}>
            <option value="">Any</option>
            <option value="1">1 day</option>
            <option value="3">3 days</option>
            <option value="7">7 days</option>
            <option value="14">14 days</option>
            <option value="30">30+ days</option>
          </select>
        </label>
        <label>Minimum sqft<input aria-label="Minimum sqft" name="minSqft" inputMode="numeric" defaultValue={initial.minSqft || ''} /></label>
        <label>Garage / parking
          <select aria-label="Garage / parking" name="parking" defaultValue={initial.parking || ''}>
            <option value="">Any</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
          </select>
        </label>
        <label>Basement
          <select aria-label="Basement" name="basement" defaultValue={initial.basement || ''}>
            <option value="">Any</option>
            <option value="finished">Finished</option>
            <option value="walkout">Walkout</option>
            <option value="separate">Separate Entrance</option>
          </select>
        </label>
        <label>Transaction type
          <select aria-label="Transaction type" name="transaction" defaultValue={transaction}>
            <option value="all">All</option>
            <option value="sale">For Sale</option>
            <option value="lease">Lease</option>
          </select>
        </label>
        <label className="listings-open-house">
          <input type="checkbox" name="openHouses" value="1" checked={openHouses} onChange={event => setOpenHouses(event.target.checked)} />
          <span className="open-house-switch" aria-hidden="true" />
          Open Houses Only
        </label>
        <div className="listings-status-toggle" role="group" aria-label="Active or sold">
          <span aria-current="page">Active</span>
          <Link href={soldHref}>Sold</Link>
        </div>
        <button className="btn btn--primary listings-apply" type="submit">Apply filters</button>
        </div>
        </div>
        <div className="listings-sheet-actions">
          <a className="btn btn--secondary" href={clearHref}>Reset</a>
          <button className="btn btn--primary" type="submit">Show {feedState.count.toLocaleString('en-CA')} homes</button>
        </div>
        </div>
        <input type="hidden" name="view" value={view} />
      </form>
      </div>
      {asset === 'all' || transaction === 'all' ? <p>This search can include residential, commercial, farm, land, and lease listings.</p> : null}
      {arrived ? <p role="status">{arrived}</p> : null}
      {offFeed ? (
        <div role="status" className="notice">
          <h2>We kept this search as you set it.</h2>
          <p>Waterfront searches stay on their own page. Other asset types can be searched here.</p>
          <p><Link href={landing}>Continue to the specialist page</Link></p>
          <p><Link href={'/listings/?' + widen.toString()}>Show residential listings instead</Link></p>
          <SaveSearch sourcePage="/listings/" assetClass="waterfront" area={initial.city && initial.city !== 'All' ? initial.city : ''} criteria={criteria} buttonLabel="Ask PRIME to watch this" />
        </div>
      ) : feedState.available && (feedState.live || view === 'map') ? (
        <div>
          {view === 'map' && sorted.length === 0 ? (
            <div role="status" className="notice listings-map-empty">
              <h2>{initial.q ? "No active listings matched '" + initial.q + "'" : 'No active listings in this search.'}</h2>
              <p>Try a different city, street, or postal code, or reset the filters and browse again.</p>
              <p><a href={clearHref}>Reset all</a></p>
            </div>
          ) : null}
          <div className="results-head">
            <p data-listing-count="true">{!feedState.live ? 'No active listings in this map area. Move the map and search this area again.' : feedState.capped ? (primeOnly ? 'Showing current PRIME listings.' : 'Showing current listings from Ontario brokerages.') + ' Results are limited to 100 listings. Create a free account to see recently sold prices.' : <>{primeOnly ? 'Showing current PRIME listings.' : 'Showing current listings from Ontario brokerages.'} <strong>{feedState.count.toLocaleString('en-CA')}</strong> {asset === 'residential' && transaction === 'sale' ? 'active residential listing' : 'active listing'}{feedState.count === 1 ? '' : 's'} in this search. Create a free account to see recently sold prices.</>}</p>
            <div className="results-tools listings-toolbar">
              {activeFilters.length ? (
                <ul className="active-filter-pills" aria-label="Active filters">
                  {activeFilters.map(filter => (
                    <li key={filter.key}>
                      <Link href={withoutFilter(filter.key)}>{filter.label} ×</Link>
                    </li>
                  ))}
                  <li><Link href={clearHref}>Reset all</Link></li>
                </ul>
              ) : <Link href={clearHref}>Reset all</Link>}
              <Link className="btn btn--secondary watch-search" href={watchHref}>Ask PRIME to watch this search</Link>
            </div>
          </div>
          <div className={view === 'map' ? 'search-split is-map' : 'search-split is-list'}>
            <div className="search-list">
          <div className="listing-card-grid">
          {visible.map((listing, index) => (
            <div
              key={listing.id}
              className={previewId === listing.id ? 'map-list-card is-active' : 'map-list-card'}
              onMouseEnter={() => { if (view === 'map') setPreviewId(listing.id); }}
            >
            <ListingCard
              listing={listing}
              href={'/listings/' + listing.id + '/' + '?from=' + encodeURIComponent(returnPath)}
              eager={index < 9}
            />
            </div>
          ))}
          </div>
          {shown < sorted.length ? <button type="button" className="button secondary" onClick={() => setShown(value => value + PAGE_SIZE)}>Show more</button> : null}
            </div>
            <aside className="search-map" data-map-panel="true">
              {areaReady ? <button type="button" className="search-this-area" onClick={searchThisArea} disabled={areaPending}>{areaPending ? 'Searching this area' : 'Search this area'}</button> : null}
              <MapCanvas
                pins={pins}
                onBounds={setBounds}
                onSelect={setPreviewId}
                onViewport={setViewport}
                onUserMove={() => setAreaReady(true)}
                fitToken={0}
                initialView={savedView}
                fitPinsOnLoad={placeFilter && !savedView}
                visible={view === 'map'}
                selectedId={previewId}
              />
              {preview ? (
                <article className="map-preview" data-listing-card="true">
                  <button type="button" className="map-preview-close" aria-label="Close" onClick={closePreview}>×</button>
                  <SaveHeart listingId={preview.id} />
                  <Link className="map-preview-link" href={'/listings/' + preview.id + '/' + '?from=' + encodeURIComponent(returnPath)}>
                    <PreviewPhoto id={preview.id} photo={preview.photo} />
                    <span className="map-preview-copy">
                      <p className="sold-price">{money(preview.listPrice, preview.transactionType)}</p>
                      <p>{[preview.beds == null ? null : preview.beds + ' bd', preview.baths == null ? null : preview.baths + ' ba', preview.propertyType, leaseLabel(preview.transactionType)].filter(Boolean).join(' · ')}</p>
                      <p>{preview.address || 'Address withheld by the seller'}</p>
                      {listingOpenHouseLine(preview) ? <p className="listing-card-open-house">{listingOpenHouseLine(preview)}</p> : null}
                      <p className="listing-card-broker">{listingCardAttribution(preview)}</p>
                    </span>
                    <span className="map-preview-open">View full listing</span>
                  </Link>
                </article>
              ) : null}
              <p className="search-map-note" hidden>{MAP_ATTRIBUTION}</p>
            </aside>
          </div>
        </div>
      ) : (
        <div role="alert" className="notice">
          <h2>{!feedState.available ? 'Active listings are unavailable.' : initial.q ? "No active listings matched '" + initial.q + "'" : recovery.addressMiss ? 'No exact address match' : 'No active listings in this search.'}</h2>
          <p>{feedState.available ? (initial.q ? 'Try a different city, street, or postal code, or clear the filters and browse again.' : (recovery.note || 'Choose a wider search below.')) : (feedState.error || 'This page is not showing sample listings.')}</p>
          {feedState.available && recovery.suggestion ? <p>Did you mean {recovery.suggestion}?</p> : null}
          {feedState.available ? (
            <>
              {initial.q ? <p><Link href={clearHref}>Reset all</Link></p> : null}
              <p>{recovery.contact ? <Link href={recovery.href}>Ask the PRIME team to search with you</Link> : <Link href={recovery.href}>Widen this search</Link>}</p>
              <p><Link className="btn btn--secondary watch-search" href={watchHref}>Ask PRIME to watch this search</Link></p>
              <SaveSearch sourcePage="/listings/" area={initial.city && initial.city !== 'All' && initial.city !== 'All Ontario' ? initial.city : ''} criteria={criteria || 'Active residential listings'} buttonLabel="Ask PRIME to watch this" />
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}

function areaBoundsFrom(initial: Record<string, string>): MapBounds | null {
  const north = Number(initial.north);
  const south = Number(initial.south);
  const east = Number(initial.east);
  const west = Number(initial.west);
  if (![north, south, east, west].every(Number.isFinite)) return null;
  return { north, south, east, west };
}
