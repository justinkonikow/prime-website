'use client';

import { useEffect, useState } from 'react';
import { BOARD_CATALOG } from '../lib/board-catalog.mjs';
import { formatTypedPrice } from '../lib/search-widen.mjs';
import { listingTypeLabel } from '../lib/listing-type.mjs';
import { MAP_ATTRIBUTION, listingsInView, mapPins } from '../lib/map-search.mjs';
import { cardMatchesExtraFilters, soldSearchHref } from '../lib/listing-filters.mjs';
import { listingCardAttribution } from '../lib/listing-attribution.mjs';
import { listingOpenHouseLine } from '../lib/open-house.mjs';
import { listingCountCopy } from '../lib/area-count-line.mjs';
import { resolveListingCoordinates } from '../lib/ontario-coordinates.mjs';
import { MapCanvas, type MapBounds } from './MapCanvas';
import { ListingCard, SaveHeart, type ListingCardData } from './ListingCard';
import { BATH_OPTIONS, BED_OPTIONS, FilterChoice, FilterSheetHead } from './FilterChoice';

export type BoardCard = ListingCardData & {
  status: string;
  photo: string;
  lat: number | null;
  lng: number | null;
  daysOnMarket?: number | null;
  buildingAreaTotal?: number | null;
  garageSpaces?: number | null;
  parkingTotal?: number | null;
  basement?: string | null;
  openHouse?: boolean;
  openHouses?: Array<{ date: string; start: string; end: string }>;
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

function mapSearchHref(board: BoardQuery) {
  const params = new URLSearchParams();
  params.set('view', 'map');
  if (board.community) params.set('q', board.community);
  else if (board.city) params.set('city', board.city);
  if (board.type === 'commercial') params.set('asset', 'commercial');
  else if (board.type === 'land') params.set('asset', 'farm');
  else if (board.type === 'waterfront') params.set('asset', 'recreational');
  else params.set('asset', 'residential');
  params.set('transaction', 'sale');
  return '/listings/?' + params.toString();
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
  const [baths, setBaths] = useState('');
  const [subtype, setSubtype] = useState('');
  const [dom, setDom] = useState('');
  const [minSqft, setMinSqft] = useState('');
  const [parking, setParking] = useState('');
  const [basement, setBasement] = useState('');
  const [openHouses, setOpenHouses] = useState(false);
  const [type, setType] = useState(board.type || 'residential');
  const [payload, setPayload] = useState<Payload | null>(initial);
  const [shown, setShown] = useState(PAGE);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [view, setView] = useState<'list' | 'map'>('map');
  const [selected, setSelected] = useState('');
  const [fitToken, setFitToken] = useState(0);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');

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

  const listings = (payload?.listings || []).filter(card => {
    const hay = [card.address, card.city, card.listingId, card.id].filter(Boolean).join(' ').toLowerCase();
    if (query.trim() && !hay.includes(query.trim().toLowerCase())) return false;
    return cardMatchesExtraFilters(card, {
      minPrice: minPrice.replace(/\D/g, ''),
      maxPrice: maxPrice.replace(/\D/g, ''),
      beds,
      baths,
      subtype,
      dom,
      minSqft,
      parking,
      basement,
      openHouses: openHouses ? '1' : '',
    });
  }).sort((left, right) => {
    if (sort === 'price-asc') return (left.listPrice ?? Number.POSITIVE_INFINITY) - (right.listPrice ?? Number.POSITIVE_INFINITY);
    if (sort === 'price-desc') return (right.listPrice ?? Number.NEGATIVE_INFINITY) - (left.listPrice ?? Number.NEGATIVE_INFINITY);
    if (sort === 'dom') return (left.daysOnMarket ?? Number.POSITIVE_INFINITY) - (right.daysOnMarket ?? Number.POSITIVE_INFINITY);
    if (sort === 'sqft') return (right.buildingAreaTotal ?? Number.NEGATIVE_INFINITY) - (left.buildingAreaTotal ?? Number.NEGATIVE_INFINITY);
    return 0;
  });
  const clientFiltered = Boolean(query.trim() || minPrice || maxPrice || beds || baths || subtype || dom || minSqft || parking || basement || openHouses);
  const reported = !payload ? null : clientFiltered ? listings.length : Number.isInteger(payload.count) ? payload.count : listings.length;
  const inView = listingsInView(listings, bounds);
  const pins = mapPins(listings);
  const placePoint = resolveListingCoordinates({
    City: board.city || board.community || '',
    CityRegion: board.community || board.city || '',
  }, { precise: false });
  const placeView = pins.length ? null : { lng: placePoint.lng, lat: placePoint.lat, zoom: 12 };
  const visible = inView.slice(0, shown);
  const disclaimer = BOARD_CATALOG.trreb_idx.disclaimer;
  const watchName = board.community || board.city || '';
  const soldHref = soldSearchHref({ city: board.city || '', q: board.community || query });
  const active = inView.find(card => card.id === selected && card.address) || inView.find(card => card.address && card.lat != null) || null;
  const preview = selected ? inView.find(card => card.id === selected) || null : null;
  const activeFilters = [
    query ? { key: 'query', label: 'Search: ' + query } : null,
    minPrice ? { key: 'minPrice', label: 'Min price: ' + minPrice } : null,
    maxPrice ? { key: 'maxPrice', label: 'Max price: ' + maxPrice } : null,
    beds ? { key: 'beds', label: 'Beds: ' + beds } : null,
    baths ? { key: 'baths', label: 'Baths: ' + baths } : null,
    subtype ? { key: 'subtype', label: 'Subtype: ' + subtype } : null,
    dom ? { key: 'dom', label: dom === '30' ? '30+ days' : dom + ' days' } : null,
    minSqft ? { key: 'minSqft', label: 'Min sqft: ' + minSqft } : null,
    parking ? { key: 'parking', label: 'Parking: ' + parking + '+' } : null,
    basement ? { key: 'basement', label: 'Basement: ' + basement } : null,
    openHouses ? { key: 'openHouses', label: 'Open houses' } : null,
  ].filter(Boolean) as { key: string; label: string }[];

  function clearFilter(key: string) {
    if (key === 'query') setQuery('');
    if (key === 'minPrice') setMinPrice('');
    if (key === 'maxPrice') setMaxPrice('');
    if (key === 'beds') setBeds('');
    if (key === 'baths') setBaths('');
    if (key === 'subtype') setSubtype('');
    if (key === 'dom') setDom('');
    if (key === 'minSqft') setMinSqft('');
    if (key === 'parking') setParking('');
    if (key === 'basement') setBasement('');
    if (key === 'openHouses') setOpenHouses(false);
  }

  function resetFilters() {
    setQuery('');
    setMinPrice('');
    setMaxPrice('');
    setBeds('');
    setBaths('');
    setSubtype('');
    setDom('');
    setMinSqft('');
    setParking('');
    setBasement('');
    setOpenHouses(false);
  }

  return (
    <div className="area-board" data-area-grid="true" data-board-map="true">
      {payload && countLabel && reported != null && reported > 0 && payload.available && !payload.capped ? (
        <p className="pilot-stat" data-listing-count="true"><strong>{reported.toLocaleString('en-CA')}</strong> {listingCountCopy(reported, countLabel)}</p>
      ) : null}
      {board.area === 'huron-county' ? (
        <nav className="county-chips" aria-label="Huron County communities">
          <a href="/bayfield/">Bayfield</a>
          <a href="/goderich/">Goderich</a>
          <a href="/exeter/">Exeter</a>
          <a href="/grand-bend/">Grand Bend</a>
        </nav>
      ) : null}
      {board.area === 'elgin-county' ? (
        <nav className="county-chips" aria-label="Elgin County communities">
          <a href="/st-thomas/">St. Thomas</a>
          <a href="/port-stanley/">Port Stanley</a>
          <a href="/aylmer/">Aylmer</a>
        </nav>
      ) : null}
      <div className="area-filter-bar">
        <button type="button" className="area-filters-open" aria-expanded={filtersOpen} aria-controls="area-filters" onClick={() => setFiltersOpen(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M8 14v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          Filters{activeFilters.length ? <span className="listings-filter-count">{activeFilters.length}</span> : null}
        </button>
        <span className="area-type-chip">{listingTypeLabel(type)}</span>
        <label className="area-search-field luxury-search">
          <span className="sr-only">Search</span>
          <svg className="luxury-search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7" /><path d="M20 20l-3.4-3.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          <input aria-label="Search listings" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search city, street, or MLS..." />
          {query ? <button type="button" className="luxury-search-clear" aria-label="Clear search" onClick={() => setQuery('')}>×</button> : null}
        </label>
        <label className="listings-sort-inline">Sort
          <select aria-label="Sort listings" value={sort} onChange={event => setSort(event.target.value)}>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="dom">Days on Market</option>
            <option value="sqft">Largest Sqft</option>
          </select>
        </label>
        <button type="button" className="btn btn--secondary area-more-toggle" aria-expanded={moreOpen} aria-controls="area-more-filters" onClick={() => setMoreOpen(value => !value)}>More Filters</button>
        <div className="view-toggle" role="group" aria-label="Results view">
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>List</button>
          <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 4l6 2 5-2v16l-5 2-6-2-5 2V6l5-2z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>Map</button>
        </div>
      </div>
      <div className="listings-quick-chips" aria-label="Quick filters">
        <button type="button" onClick={() => setFiltersOpen(true)}>Price</button>
        <button type="button" onClick={() => setFiltersOpen(true)}>Beds</button>
        <button type="button" onClick={() => setFiltersOpen(true)}>Type</button>
        <span aria-current="page">Sale</span>
        <a href={soldHref}>Sold</a>
      </div>
      {filtersOpen ? <button type="button" className="area-filters-backdrop" aria-label="Close filters" onClick={() => setFiltersOpen(false)} /> : null}
      <form id="area-filters" className={filtersOpen ? 'area-search is-open' : 'area-search'} action="#area-listings" onSubmit={event => event.preventDefault()} role={filtersOpen ? 'dialog' : undefined} aria-label={filtersOpen ? 'Filters' : undefined}>
        <FilterSheetHead onClose={() => setFiltersOpen(false)} />
        <div className="listings-filter-scroll">
        <label className="area-sort-drawer">Sort
          <select aria-label="Sort listings in filters" value={sort} onChange={event => setSort(event.target.value)}>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="dom">Days on Market</option>
            <option value="sqft">Largest Sqft</option>
          </select>
        </label>
        <label>Minimum price
          <input aria-label="Minimum price" inputMode="numeric" value={minPrice} onChange={event => setMinPrice(formatTypedPrice(event.target.value))} />
        </label>
        <label>Maximum price
          <input aria-label="Maximum price" inputMode="numeric" value={maxPrice} onChange={event => setMaxPrice(formatTypedPrice(event.target.value))} />
        </label>
        <div className="filter-price-presets" aria-label="Price presets">
          {[['', 'Any'], ['500000', 'Under $500k'], ['750000', 'Under $750k'], ['1000000', 'Under $1M'], ['1500000', 'Under $1.5M']].map(([value, label]) => (
            <button key={label} type="button" className={maxPrice.replace(/\D/g, '') === value ? 'filter-pill is-active' : 'filter-pill'} aria-pressed={maxPrice.replace(/\D/g, '') === value} onClick={() => setMaxPrice(value ? formatTypedPrice(value) : '')}>{label}</button>
          ))}
        </div>
        <label className="area-compact-filter">Bedrooms
          <input aria-label="Minimum bedrooms" inputMode="numeric" value={beds} onChange={event => setBeds(event.target.value.replace(/\D/g, '').slice(0, 2))} />
        </label>
        <label className="area-compact-filter">Bathrooms
          <input aria-label="Minimum bathrooms" inputMode="numeric" value={baths} onChange={event => setBaths(event.target.value.replace(/\D/g, '').slice(0, 2))} />
        </label>
        <label className="area-compact-filter">Type
          <select aria-label="Property type" value={type} onChange={event => setType(event.target.value)}>
            <option value="residential">Homes</option>
            <option value="waterfront">Waterfront</option>
            <option value="commercial">Commercial</option>
            <option value="land">Land</option>
          </select>
        </label>
        <div className="area-pill-filters">
          <FilterChoice legend="Beds" ariaLabel="Minimum bedrooms pills" value={beds} options={BED_OPTIONS} onChange={setBeds} />
          <FilterChoice legend="Baths" ariaLabel="Minimum bathrooms pills" value={baths} options={BATH_OPTIONS} onChange={setBaths} />
          <FilterChoice legend="Property type" ariaLabel="Property type pills" value={type} options={[{ value: 'residential', label: 'Homes' }, { value: 'waterfront', label: 'Waterfront' }, { value: 'commercial', label: 'Commercial' }, { value: 'land', label: 'Land' }]} onChange={setType} />
        </div>
        <div id="area-more-filters" className={moreOpen || filtersOpen ? 'area-more-filters is-open' : 'area-more-filters'}>
          <label>Property subtype
            <select aria-label="Property subtype" value={subtype} onChange={event => setSubtype(event.target.value)}>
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
            <select aria-label="Days on market" value={dom} onChange={event => setDom(event.target.value)}>
              <option value="">Any</option>
              <option value="1">1 day</option>
              <option value="3">3 days</option>
              <option value="7">7 days</option>
              <option value="14">14 days</option>
              <option value="30">30+ days</option>
            </select>
          </label>
          <label>Minimum sqft
            <input aria-label="Minimum sqft" inputMode="numeric" value={minSqft} onChange={event => setMinSqft(event.target.value.replace(/\D/g, '').slice(0, 6))} />
          </label>
          <label>Garage / parking
            <select aria-label="Garage / parking" value={parking} onChange={event => setParking(event.target.value)}>
              <option value="">Any</option>
              <option value="1">1+</option>
              <option value="2">2+</option>
              <option value="3">3+</option>
            </select>
          </label>
          <label>Basement
            <select aria-label="Basement" value={basement} onChange={event => setBasement(event.target.value)}>
              <option value="">Any</option>
              <option value="finished">Finished</option>
              <option value="walkout">Walkout</option>
              <option value="separate">Separate Entrance</option>
            </select>
          </label>
          <label className="listings-open-house">
            <input type="checkbox" checked={openHouses} onChange={event => setOpenHouses(event.target.checked)} />
            <span className="open-house-switch" aria-hidden="true" />
            Open Houses Only
          </label>
          <div className="listings-status-toggle" role="group" aria-label="Active or sold">
            <span aria-current="page">Active</span>
            <a href={soldHref}>Sold</a>
          </div>
        </div>
        </div>
        <div className="listings-sheet-actions">
          <button type="button" className="btn btn--secondary" onClick={resetFilters}>Reset</button>
          <button type="button" className="area-filters-close" onClick={() => setFiltersOpen(false)}>Show {listings.length.toLocaleString('en-CA')} homes</button>
        </div>
      </form>
      {activeFilters.length ? (
        <ul className="active-filter-pills" aria-label="Active filters">
          {activeFilters.map(filter => (
            <li key={filter.key}>
              <button type="button" onClick={() => clearFilter(filter.key)}>{filter.label} ×</button>
            </li>
          ))}
          <li><button type="button" onClick={resetFilters}>Reset all</button></li>
        </ul>
      ) : null}
      <div id="area-listings">
        {!payload ? (
          <div className="area-cards" aria-busy="true">
            <div className="area-card area-skeleton" />
            <div className="area-card area-skeleton" />
            <div className="area-card area-skeleton" />
          </div>
        ) : (
          <div className={(view === 'map' ? 'search-split is-map' : 'search-split is-list') + (listings.length ? '' : ' is-empty')}>
            <div className="search-list">
              {reported === 0 || (clientFiltered && listings.length === 0) ? (
                <div className="county-empty" role="status">
                  <p className="pilot-empty">{payload.available ? 'Nothing is listed in this search right now.' : 'Listings are not available in this search right now.'}</p>
                  <p>Ask PRIME to watch this area, or open the full map search.</p>
                  {clientFiltered ? <p><button type="button" className="btn btn--secondary" onClick={resetFilters}>Reset all</button></p> : null}
                  <p><a className="btn btn--primary" href="/listings/?view=map">Open map search</a></p>
                </div>
              ) : null}
              {listings.length ? (
                <>
                  <div className="listing-card-grid area-cards">
                    {visible.map((card, index) => (
                      <div
                        className={selected === card.id ? 'area-card is-active' : 'area-card'}
                        key={card.id}
                        onMouseEnter={() => { if (view === 'map') setSelected(card.id); }}
                      >
                        <ListingCard listing={card} href={'/listings/' + card.id + '/'} eager={index < 6} />
                      </div>
                    ))}
                  </div>
                  {shown < inView.length ? <button type="button" className="button secondary" onClick={() => setShown(value => value + PAGE)}>Show more</button> : null}
                  {payload?.capped ? <p className="pilot-note">A selection of current listings.</p> : null}
                  <p className="area-attribution">Listing information is courtesy of the listing brokerage. The information is deemed reliable but is not guaranteed.</p>
                </>
              ) : null}
            </div>
            <aside className="search-map" data-map-panel="true">
              <MapCanvas
                pins={pins}
                onBounds={setBounds}
                onSelect={setSelected}
                fitToken={fitToken}
                fitPinsOnLoad
                initialView={placeView}
                visible={view === 'map'}
                selectedId={selected || null}
              />
              {preview ? (
                <article className="map-preview" data-listing-card="true">
                  <button type="button" className="map-preview-close" aria-label="Close" onClick={() => setSelected('')}>×</button>
                  <SaveHeart listingId={preview.id} />
                  <a className="map-preview-link" href={'/listings/' + preview.id + '/'}>
                    {preview.photo ? <img src={preview.photo} alt="" /> : <span className="map-preview-photo" aria-hidden="true" />}
                    <span className="map-preview-copy">
                      <p className="sold-price">{preview.listPrice == null ? 'Price not reported' : new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(preview.listPrice)}</p>
                      <p>{[preview.beds == null ? null : preview.beds + ' bd', preview.baths == null ? null : preview.baths + ' ba'].filter(Boolean).join(' · ')}</p>
                      <p>{preview.address || 'Address withheld by the seller'}</p>
                      {listingOpenHouseLine(preview) ? <p className="listing-card-open-house">{listingOpenHouseLine(preview)}</p> : null}
                      <p className="listing-card-broker">{listingCardAttribution(preview)}</p>
                    </span>
                  </a>
                </article>
              ) : null}
              <p className="search-map-note">{MAP_ATTRIBUTION}</p>
              <p className="search-map-note">{disclaimer}</p>
              {active ? (
                <article data-listing-card="true" data-map-card="true">
                  <p>{active.address}</p>
                  <p>{listingCardAttribution(active)}</p>
                </article>
              ) : null}
              <div className="search-map-pins">
                {pins.map(pin => (
                  <button type="button" data-listing-card="true" data-map-pin={pin.id} key={pin.id} onClick={() => setSelected(pin.id)}>{listingCardAttribution(pin)}</button>
                ))}
              </div>
              <button type="button" onClick={() => { setBounds(null); setFitToken(value => value + 1); }}>Show the whole area</button>
            </aside>
          </div>
        )}
      </div>
      <p className="area-board-links">
        <a className="btn btn--secondary" href={mapSearchHref(board)}>Open in Full Map Search</a>
        <a className="btn btn--secondary watch-search" href={'/alerts/' + (watchName ? '?area=' + encodeURIComponent(watchName) : '')}>Ask PRIME to watch this search</a>
      </p>
    </div>
  );
}
