import { listingCardAttribution } from '../lib/listing-attribution.mjs';
import { communityHref } from '../lib/listing-detail.mjs';
import { monthlyHousingCost } from '../lib/mortgage.mjs';

export function listingMoney(value: number | null | undefined) {
  if (value == null) return 'Price on request';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

export type ListingFactFields = {
  id?: string;
  listingId?: string | null;
  address: string | null;
  listPrice: number | null;
  soldPrice?: number | null;
  soldDate?: string | null;
  listOfficeName: string;
  city: string | null;
  cityRegion?: string | null;
  beds: number | null;
  baths: number | null;
  propertyType: string | null;
  propertySubType?: string | null;
  transactionType?: string | null;
  listAgentName: string | null;
  status?: string | null;
  publicRemarks?: string | null;
  virtualTourUrl?: string | null;
  livingAreaRange?: string | null;
  buildingAreaTotal?: number | null;
  lotSizeDimensions?: string | null;
  lotWidth?: number | null;
  lotDepth?: number | null;
  garageSpaces?: number | null;
  parkingTotal?: number | null;
  taxAnnualAmount?: number | null;
  taxYear?: number | null;
  daysOnMarket?: number | null;
  associationFee?: number | null;
  yearBuilt?: number | null;
  architecturalStyle?: string | null;
  heating?: string | null;
  cooling?: string | null;
  basement?: string | null;
  interiorFeatures?: string | null;
  exteriorFeatures?: string | null;
  appliances?: string | null;
  flooring?: string | null;
  zoning?: string | null;
  zoningDescription?: string | null;
  possessionDetails?: string | null;
  crossStreet?: string | null;
  postalCode?: string | null;
  countyOrParish?: string | null;
  bedroomsAboveGrade?: number | null;
  bedroomsBelowGrade?: number | null;
  bathroomsFull?: number | null;
  bathroomsHalf?: number | null;
  garageType?: string | null;
  heatSource?: string | null;
  sewer?: string | null;
  waterSource?: string | null;
  fireplace?: string | null;
  originalListPrice?: number | null;
  listingContractDate?: string | null;
  rooms?: Array<{ name: string; level: string; dimensions: string; description?: string }>;
  priceHistory?: Array<{ date: string; event: string; price: number | null }>;
  schools?: Array<{ name: string; level: string; distance: string }>;
  openHouses?: Array<{ date: string; start: string; end: string; remarks?: string }>;
  delta?: { label: string } | null;
};

function mlsLabel(listing: ListingFactFields) {
  return listing.listingId || listing.id || '';
}

function sqftLabel(listing: ListingFactFields) {
  if (listing.livingAreaRange) return listing.livingAreaRange + ' sqft';
  if (listing.buildingAreaTotal != null) return listing.buildingAreaTotal + ' sqft';
  return 'Sqft n/a';
}

function lotLabel(listing: ListingFactFields) {
  if (listing.lotSizeDimensions) return listing.lotSizeDimensions;
  if (listing.lotWidth != null && listing.lotDepth != null) return listing.lotWidth + ' x ' + listing.lotDepth;
  return 'Lot n/a';
}

function garageLabel(listing: ListingFactFields) {
  if (listing.garageSpaces != null) return listing.garageSpaces + ' garage';
  if (listing.parkingTotal != null) return listing.parkingTotal + ' parking';
  return 'Parking n/a';
}

function SpecIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    beds: 'M3 10.5V19h18v-8.5M3 14h18M7 10.5V8.2A2.2 2.2 0 0 1 9.2 6h5.6A2.2 2.2 0 0 1 17 8.2v2.3',
    baths: 'M5 12h14v3.5A3.5 3.5 0 0 1 15.5 19h-7A3.5 3.5 0 0 1 5 15.5V12Zm2-5.5A2.5 2.5 0 0 1 9.5 4H11v3',
    sqft: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    lot: 'M4 19 12 5l8 14H4Z',
    garage: 'M4 11 12 5l8 6v8H4v-8Zm3 8v-5h10v5',
    type: 'M4 11 12 4l8 7v9H4v-9Zm6 9v-6h4v6',
    taxes: 'M7 4h10v16H7V4Zm3 4h4M10 12h4M10 16h4',
    dom: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
  };
  return (
    <svg className="listing-spec-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name] || paths.type} />
    </svg>
  );
}

function rows(pairs: Array<[string, string | number | null | undefined]>) {
  return pairs.filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '');
}

export function ListingFacts({
  listing,
  part = 'all',
  sold = false,
}: {
  listing: ListingFactFields;
  part?: 'all' | 'header' | 'details' | 'overview' | 'rooms' | 'specs' | 'history' | 'schools';
  sold?: boolean;
}) {
  const lease = listing.transactionType === 'For Lease' || listing.transactionType === 'For Sale or Lease';
  const price = sold ? listing.soldPrice ?? null : listing.listPrice;
  const estimate = !sold && !lease && listing.listPrice != null
    ? monthlyHousingCost({ price: listing.listPrice, down: 20, mode: 'percent', rate: 4.75, years: 25, taxAnnual: listing.taxAnnualAmount || 0, condoFee: listing.associationFee || 0 })
    : null;
  const place = communityHref(listing.city, listing.cityRegion);
  const header = (
    <>
      <nav className="listing-breadcrumbs" aria-label="Breadcrumb">
        <a href={sold ? '/sold/' : '/listings/'}>{sold ? 'Sold' : 'Listings'}</a>
        <span>/</span>
        <a href={place.href}>{listing.city || 'Ontario'}</a>
        {listing.cityRegion ? <><span>/</span><span>{listing.cityRegion}</span></> : null}
      </nav>
      <div className="eyebrow">{sold ? 'Sold listing' : lease ? 'Active lease listing' : 'Active listing'}</div>
      <h1>{listing.address || 'Address withheld by the seller'}</h1>
      <div className="listing-price-row">
        <p className="sold-price">{listingMoney(price)}{lease && listing.listPrice != null ? '/mo' : ''}</p>
        {sold && listing.delta ? <span className="listing-delta">{listing.delta.label}</span> : null}
        {estimate ? <p className="listing-payment-est">Est. {listingMoney(Math.round(estimate.total))}/mo</p> : null}
      </div>
      {sold ? <p className="listing-sold-meta">{[listing.soldDate ? 'Sold ' + listing.soldDate : null, listing.listPrice != null ? 'Listed at ' + listingMoney(listing.listPrice) : null, listing.daysOnMarket != null ? listing.daysOnMarket + ' days on market' : null].filter(Boolean).join(' · ')}</p> : null}
      <p className="listing-quick-specs">{[
        listing.beds == null ? null : listing.beds + ' bd',
        listing.baths == null ? null : listing.baths + ' ba',
        listing.propertyType,
        lease ? 'For Lease' : null,
      ].filter(Boolean).join(' · ')}{mlsLabel(listing) ? <>{listing.beds != null || listing.baths != null || listing.propertyType || lease ? ' · ' : ''}<span className="listing-mls">MLS# {mlsLabel(listing)}</span></> : null}</p>
    </>
  );
  const specs = (
    <ul className="listing-spec-strip" data-spec-strip="true">
      <li><SpecIcon name="beds" /><strong>{listing.beds ?? 'n/a'}</strong><span>Beds</span></li>
      <li><SpecIcon name="baths" /><strong>{listing.baths ?? 'n/a'}</strong><span>Baths</span></li>
      <li><SpecIcon name="sqft" /><strong>{sqftLabel(listing)}</strong><span>Sqft</span></li>
      <li><SpecIcon name="lot" /><strong>{lotLabel(listing)}</strong><span>Lot</span></li>
      <li><SpecIcon name="garage" /><strong>{garageLabel(listing)}</strong><span>Garage/Parking</span></li>
      <li><SpecIcon name="type" /><strong>{listing.propertySubType || listing.propertyType || 'Home'}</strong><span>Type</span></li>
      <li><SpecIcon name="taxes" /><strong>{listing.taxAnnualAmount == null ? 'Tax n/a' : listingMoney(listing.taxAnnualAmount)}</strong><span>Taxes</span></li>
      <li><SpecIcon name="dom" /><strong>{listing.daysOnMarket == null ? 'DOM n/a' : listing.daysOnMarket}</strong><span>DOM</span></li>
    </ul>
  );
  const overview = (
    <section id="overview" className="listing-section" data-public-remarks="true">
      <h2>Overview</h2>
      {listing.openHouses && listing.openHouses.length ? (
        <p className="listing-open-house">Open House {listing.openHouses.map(item => item.date + (item.start ? ' ' + item.start : '') + (item.end ? ' to ' + item.end : '')).join(' · ')}</p>
      ) : null}
      <p className="listing-remarks">{listing.publicRemarks || 'The public description was not included for this listing.'}</p>
      <ul className="listing-highlights">
        {[listing.architecturalStyle, listing.basement ? listing.basement + ' basement' : '', listing.heating, listing.cooling, listing.garageType].filter(Boolean).map(item => <li key={String(item)}>{item}</li>)}
      </ul>
      {listing.virtualTourUrl ? <p><a href={listing.virtualTourUrl} rel="noopener noreferrer">Virtual tour</a></p> : null}
    </section>
  );
  const detailGroups = [
    ['Interior & Features', rows([
      ['Bedrooms above grade', listing.bedroomsAboveGrade],
      ['Bedrooms below grade', listing.bedroomsBelowGrade],
      ['Full bathrooms', listing.bathroomsFull],
      ['Half bathrooms', listing.bathroomsHalf],
      ['Interior features', listing.interiorFeatures],
      ['Appliances', listing.appliances],
      ['Flooring', listing.flooring],
      ['Fireplace', listing.fireplace],
      ['Basement', listing.basement],
    ])],
    ['Exterior & Lot', rows([
      ['Lot size', listing.lotSizeDimensions],
      ['Lot width', listing.lotWidth],
      ['Lot depth', listing.lotDepth],
      ['Zoning', [listing.zoning, listing.zoningDescription].filter(Boolean).join(' · ')],
      ['Exterior features', listing.exteriorFeatures],
      ['Cross street', listing.crossStreet],
    ])],
    ['Building & Systems', rows([
      ['Style', listing.architecturalStyle],
      ['Year built', listing.yearBuilt],
      ['Heating', listing.heating],
      ['Heat source', listing.heatSource],
      ['Cooling', listing.cooling],
      ['Sewer', listing.sewer],
      ['Water', listing.waterSource],
      ['Garage', [listing.garageSpaces, listing.garageType].filter(value => value !== null && value !== '').join(' ')],
    ])],
    ['Financials & Taxes', rows([
      ['Taxes', listing.taxAnnualAmount == null ? '' : listingMoney(listing.taxAnnualAmount)],
      ['Tax year', listing.taxYear],
      ['Condo fee', listing.associationFee == null ? '' : listingMoney(listing.associationFee)],
      ['Original list price', listing.originalListPrice == null ? '' : listingMoney(listing.originalListPrice)],
    ])],
    ['Listing & Brokerage', rows([
      ['MLS#', mlsLabel(listing)],
      ['Listed', listing.listingContractDate],
      ['Days on market', listing.daysOnMarket],
      ['Possession', listing.possessionDetails],
      ['Listing brokerage', listing.listOfficeName],
      ['Listing agent', listing.listAgentName],
      ['Community', listing.cityRegion || listing.city],
      ['Postal code', listing.postalCode],
    ])],
  ] as Array<[string, Array<[string, string | number | null | undefined]>]>;
  const details = (
    <section id="property-details" className="listing-section" data-property-details="true">
      <h2>Property Details</h2>
      <div className="listing-spec-groups">
        {detailGroups.map(([title, items]) => (
          <section key={title}>
            <h3>{title}</h3>
            <dl>
              {items.map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p className="listing-card-broker">{listingCardAttribution(listing)}</p>
      <p className="notice">The information is deemed reliable but is not guaranteed accurate by PROPTX.</p>
    </section>
  );
  const rooms = (
    <section id="rooms" className="listing-section" data-room-table="true">
      <h2>Rooms</h2>
      {listing.rooms && listing.rooms.length ? (
        <table className="listing-room-table">
          <thead><tr><th>Level</th><th>Room</th><th>Dimensions</th></tr></thead>
          <tbody>
            {listing.rooms.map(room => (
              <tr key={room.level + room.name}><td>{room.level}</td><td>{room.name}</td><td>{room.dimensions}</td></tr>
            ))}
          </tbody>
        </table>
      ) : <p>Room dimensions were not included for this listing.</p>}
    </section>
  );
  const history = (
    <section id="history" className="listing-section" data-price-history="true">
      <h2>History</h2>
      {listing.priceHistory && listing.priceHistory.length ? (
        <table className="listing-room-table">
          <thead><tr><th>Date</th><th>Event</th><th>Price</th></tr></thead>
          <tbody>
            {listing.priceHistory.map(row => (
              <tr key={row.date + row.event}><td>{row.date}</td><td>{row.event}</td><td>{row.price == null ? 'Price on request' : listingMoney(row.price)}</td></tr>
            ))}
          </tbody>
        </table>
      ) : <p>Price history was not included for this listing.</p>}
    </section>
  );
  const schools = (
    <section id="schools" className="listing-section" data-schools="true">
      <h2>Schools</h2>
      <p>School names below are a starting point. Confirm current boundaries with the local school board before you buy.</p>
      {listing.schools && listing.schools.length ? (
        <table className="listing-room-table">
          <thead><tr><th>School</th><th>Level</th><th>Distance</th></tr></thead>
          <tbody>
            {listing.schools.map(row => (
              <tr key={row.name}><td>{row.name}</td><td>{row.level}</td><td>{row.distance}</td></tr>
            ))}
          </tbody>
        </table>
      ) : <p>Nearby schools were not included for this listing.</p>}
    </section>
  );
  if (part === 'header') return <article data-listing-card="true" className="listing-facts">{header}</article>;
  if (part === 'specs') return specs;
  if (part === 'overview') return overview;
  if (part === 'details') return <article data-listing-card="true" className="listing-details">{details}</article>;
  if (part === 'rooms') return rooms;
  if (part === 'history') return history;
  if (part === 'schools') return schools;
  return (
    <article data-listing-card="true" className="listing-facts">
      {header}
      {specs}
      {overview}
      {details}
      {rooms}
    </article>
  );
}
