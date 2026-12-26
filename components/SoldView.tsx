import Link from 'next/link';
import { MEMBER_CITIES } from '../lib/member-session.mjs';
import { MEMBER_RESIDENTIAL_TYPES } from '../lib/vow-client.mjs';
import { formatCad } from '../lib/sold-search.mjs';
import { listingCardAttribution } from '../lib/listing-attribution.mjs';

type Point = { lat: number; lng: number };
type Listing = {
  id: string;
  address: string | null;
  city: string | null;
  soldPrice: number | null;
  listPrice: number | null;
  soldDate: string | null;
  beds: number | null;
  baths: number | null;
  daysOnMarket: number | null;
  propertyType: string | null;
  listOfficeName: string | null;
  listAgentName: string | null;
  soldToListPercent: number | null;
  coordinates: Point | null;
};

type Result = {
  city: string;
  preset: string;
  sort: string;
  page: number;
  pageSize: number;
  pageCount: number;
  listings: Array<Listing | undefined>;
  displayable: Array<Listing | undefined>;
  displayableCount: number;
  feedMatchCount: number | null;
  withheld: { attribution: number; permission: number; rental: number };
  hasNext: boolean;
  truncated: boolean;
  filters: { soldFrom?: string; soldTo?: string; propertyType?: string; minSoldPrice?: number; maxSoldPrice?: number; minBeds?: number; maxBeds?: number };
  minBaths: number | null;
  maxBaths: number | null;
  today: string;
  refreshedAt?: number;
  inquiryCap?: number;
  capped?: boolean;
};

function href(path: string, query: Record<string, string | undefined>, overrides: Record<string, string | undefined> = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...query, ...overrides })) {
    if (value) params.set(key, value);
  }
  const text = params.toString();
  return text ? path + '?' + text : path;
}

function money(value: number | null) {
  return value == null ? '' : String(value);
}

export function SoldView({ result, query, mode, focus }: { result: Result; query: Record<string, string | undefined>; mode: string; focus?: string }) {
  const displayable = result.displayable.filter((row): row is Listing => !!row);
  const listings = result.listings.filter((row): row is Listing => !!row);
  const points = displayable.filter(row => row.coordinates);
  const bounds = boundsOf(points.map(row => row.coordinates as Point));
  const start = result.displayableCount === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const end = (result.page - 1) * result.pageSize + listings.length;
  const updated = result.refreshedAt ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', dateStyle: 'medium', timeStyle: 'short' }).format(result.refreshedAt) : result.today;

  const chip = (label: string, overrides: Record<string, string | undefined>) => (
    <Link href={href('/sold', query, { page: undefined, focus: undefined, ...overrides })}>{label}</Link>
  );
  return (
    <div className="sold-shell">
      {mode === 'fixture' && <p className="banner">Preview data only. These are synthetic sales dated around {result.today}, for layout and compliance checks. They are not MLS® records and they are not a count of London sales.</p>}
      <form className="sold-filters" action="/sold" method="get">
        <div className="sold-chips">
          {chip('Last 30 days', { preset: '30' })}
          {chip('Last 90 days', { preset: '90' })}
          {chip('Last year', { preset: '365' })}
          {chip('London', { city: 'London' })}
          {chip('Grand Bend', { city: 'Grand Bend' })}
          {chip('Exeter', { city: 'Exeter' })}
          {chip('St. Thomas', { city: 'St. Thomas' })}
        </div>
        <div className="sold-filter-grid">
          <label>Area<select name="city" defaultValue={result.city}>{MEMBER_CITIES.map(city => <option key={city}>{city}</option>)}</select></label>
          <label>Dates<select name="preset" defaultValue={result.preset}><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option><option value="custom">Custom</option><option value="all">All sample dates</option></select></label>
          <label>From<input name="soldFrom" type="date" defaultValue={result.filters.soldFrom || ''} /></label>
          <label>To<input name="soldTo" type="date" defaultValue={result.filters.soldTo || ''} /></label>
          <label>Min price<input name="minPrice" inputMode="numeric" defaultValue={money(result.filters.minSoldPrice ?? null)} /></label>
          <label>Max price<input name="maxPrice" inputMode="numeric" defaultValue={money(result.filters.maxSoldPrice ?? null)} /></label>
          <label>Min beds<input name="minBeds" inputMode="numeric" defaultValue={money(result.filters.minBeds ?? null)} /></label>
          <label>Max beds<input name="maxBeds" inputMode="numeric" defaultValue={money(result.filters.maxBeds ?? null)} /></label>
          <label>Min baths<input name="minBaths" inputMode="numeric" defaultValue={money(result.minBaths)} /></label>
          <label>Max baths<input name="maxBaths" inputMode="numeric" defaultValue={money(result.maxBaths)} /></label>
          <label>Type<select name="propertyType" defaultValue={result.filters.propertyType || ''}><option value="">All residential</option>{MEMBER_RESIDENTIAL_TYPES.map(type => <option key={type}>{type}</option>)}</select></label>
          <label>Sort<select name="sort" defaultValue={result.sort}><option value="sold-desc">Newest sold</option><option value="sold-asc">Oldest sold</option><option value="price-desc">Price high to low</option><option value="price-asc">Price low to high</option><option value="beds-desc">Most bedrooms</option><option value="dom-asc">Fewest days on market</option></select></label>
        </div>
        <button type="submit">Update search</button>
      </form>
      <div className="sold-stage">
        <div className="sold-map-pane" aria-label="Map of sales in this search">
          <svg viewBox="0 0 800 640" role="img">
            <title>{`Sold sales plotted for ${result.city}`}</title>
            <rect width="800" height="640" fill="#e8edf5" />
            {points.map(row => {
              const spot = project(row.coordinates as Point, bounds);
              const selected = focus === row.id;
              return (
                <a key={row.id} href={href('/sold', query, { focus: row.id })} data-listing-card="true" className={selected ? 'is-focus' : undefined}>
                  <circle cx={spot.x} cy={spot.y} r={selected ? 7 : 4.5}>
                    <title>{`${row.address || 'Address withheld'} · ${formatCad(row.soldPrice)}`}</title>
                  </circle>
                </a>
              );
            })}
          </svg>
          <span className="sold-map-caption" data-listing-count="true">{points.length} mapped · address-withheld rows are not plotted</span>
        </div>
        <div className="sold-list-pane">
          <p className="sold-count" data-listing-count="true"><strong>{result.displayableCount.toLocaleString('en-CA')}</strong> sales in this search in {result.city}{result.filters.soldFrom ? ` · ${result.filters.soldFrom} to ${result.filters.soldTo}` : ''}{result.capped ? ` · limited to ${result.inquiryCap || 100} listings for this search` : ''}</p>
          <p>Last updated {updated}. Data older than 24 hours is not shown.</p>
          <p data-listing-count="true">{result.displayableCount ? `Showing ${start} to ${end} of ${result.displayableCount}. ` : 'No sales to show on this page. '}{result.feedMatchCount != null ? `The source reported ${result.feedMatchCount.toLocaleString('en-CA')} matches before these results were filtered. ` : ''}{result.withheld.attribution ? `${result.withheld.attribution} hidden without a listing brokerage. ` : ''}This is not every sale in the market.</p>
          {listings.map(row => (
            <article key={row.id} id={'sold-' + row.id} data-listing-card="true" className={focus === row.id ? 'sold-card is-focus' : 'sold-card'}>
              <div className="sold-swatch">{row.daysOnMarket == null ? 'DOM not reported' : `${row.daysOnMarket} days`}</div>
              <div>
                <p className="sold-price">{formatCad(row.soldPrice)} {row.listPrice != null && <span className="sold-list-price">list {formatCad(row.listPrice)}{row.soldToListPercent != null ? ` · ${row.soldToListPercent}% of list` : ''}</span>}</p>
                <p><Link href={'/sold/' + row.id + '/'}>{row.address || 'Address withheld by the seller'}</Link></p>
                <p className="broker listing-card-broker">{listingCardAttribution(row)}</p>
                <p>{[row.city, row.beds == null ? null : row.beds + ' bd', row.baths == null ? null : row.baths + ' ba', row.soldDate ? 'Sold ' + row.soldDate : null, row.propertyType].filter(Boolean).join(' · ')}{row.daysOnMarket != null && <> · <span className="sold-dom">{row.daysOnMarket} days on market</span></>}</p>
              </div>
            </article>
          ))}
          <nav className="pagination" aria-label="Sold results pages">
            {result.page > 1 ? <Link href={href('/sold', query, { page: String(result.page - 1), focus: undefined })}>Previous</Link> : <span />}
            <span>Page {result.page} of {result.pageCount}</span>
            {result.hasNext ? <Link href={href('/sold', query, { page: String(result.page + 1), focus: undefined })}>Next</Link> : <span />}
          </nav>
        </div>
      </div>
    </div>
  );
}

function boundsOf(points: Point[]) {
  if (!points.length) return { north: 44, south: 42, east: -80, west: -83 };
  let north = -90, south = 90, east = -180, west = 180;
  for (const point of points) {
    north = Math.max(north, point.lat);
    south = Math.min(south, point.lat);
    east = Math.max(east, point.lng);
    west = Math.min(west, point.lng);
  }
  const latPad = Math.max(0.02, (north - south) * 0.15 || 0.02);
  const lngPad = Math.max(0.02, (east - west) * 0.15 || 0.02);
  return { north: north + latPad, south: south - latPad, east: east + lngPad, west: west - lngPad };
}

function project(point: Point, bounds: { north: number; south: number; east: number; west: number }) {
  const x = 36 + ((point.lng - bounds.west) / (bounds.east - bounds.west)) * 728;
  const y = 28 + ((bounds.north - point.lat) / (bounds.north - bounds.south)) * 584;
  return { x, y };
}
