'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LeadForm } from './LeadForm';
import { SaveSearch } from './SaveSearch';

const CITIES = ['All', 'London', 'Grand Bend', 'Bayfield', 'Exeter', 'Ilderton', 'Lucan', 'Ailsa Craig', 'Sarnia', 'St. Thomas', 'Chatham-Kent', 'Woodstock', 'Tillsonburg', 'Norfolk County', 'Oxford County', 'Perth County'];

export type ActiveCard = {
  id: string;
  address: string | null;
  city: string | null;
  listPrice: number | null;
  beds: number | null;
  baths: number | null;
  propertyType: string | null;
  listOfficeName: string;
  listAgentName: string | null;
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

function money(value: number | null) {
  if (value == null) return 'Price not reported';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

export function ListingsBrowser({ initial, feed }: { initial: Record<string, string>; feed: ActiveFeed }) {
  const [open, setOpen] = useState(false);
  const asset = initial.asset || 'residential';
  const transaction = initial.transaction || 'sale';
  const offFeed = asset === 'commercial' || asset === 'farm' || asset === 'recreational' || transaction === 'lease';
  const landing = asset === 'commercial' ? '/commercial/' : asset === 'farm' ? '/farms/' : asset === 'recreational' ? '/waterfront/' : '/listings/';
  const criteria = [
    initial.q ? 'Search: ' + initial.q : '',
    initial.city && initial.city !== 'All' ? 'City: ' + initial.city : '',
    initial.minPrice ? 'Min price: ' + initial.minPrice : '',
    initial.maxPrice ? 'Max price: ' + initial.maxPrice : '',
    initial.beds ? 'Beds: ' + initial.beds : '',
    initial.baths ? 'Baths: ' + initial.baths : '',
    'Asset: ' + asset,
    'Transaction: ' + transaction,
  ].filter(Boolean).join('. ');
  const widen = new URLSearchParams();
  if (initial.q) widen.set('q', initial.q);
  widen.set('asset', 'residential');
  widen.set('transaction', 'sale');

  return (
    <>
      <form className="search-line" action="/listings/" method="get">
        <label className="grow">Search properties
          <input aria-label="Search listings" name="q" defaultValue={initial.q || ''} placeholder="Address, city or postal code" />
        </label>
        <label>City
          <select aria-label="City / municipality / county" name="city" defaultValue={initial.city || 'All'}>
            {CITIES.map(city => <option key={city}>{city}</option>)}
          </select>
        </label>
        <label>Minimum price<input aria-label="Minimum price" name="minPrice" inputMode="numeric" defaultValue={initial.minPrice || ''} /></label>
        <label>Maximum price<input aria-label="Maximum price" name="maxPrice" inputMode="numeric" defaultValue={initial.maxPrice || ''} /></label>
        <label>Minimum bedrooms<input aria-label="Minimum bedrooms" name="beds" inputMode="numeric" defaultValue={initial.beds || ''} /></label>
        <label>Minimum bathrooms<input aria-label="Minimum bathrooms" name="baths" inputMode="numeric" defaultValue={initial.baths || ''} /></label>
        <input type="hidden" name="asset" value={offFeed ? asset : 'residential'} />
        <input type="hidden" name="transaction" value={offFeed ? transaction : 'sale'} />
        <button type="submit">Search</button>
      </form>
      <p>This page shows active homes for sale. Farms, land, and commercial listings have their own pages.</p>
      {offFeed ? (
        <div role="status" className="notice">
          <h2>We kept this search as you set it.</h2>
          <p>Farm, commercial, and waterfront searches stay on their own pages. Residential listings are a separate choice.</p>
          <p><Link href={landing}>Continue to the specialist page</Link></p>
          <p><Link href={'/listings/?' + widen.toString()}>Show residential listings instead</Link></p>
          <SaveSearch sourcePage="/listings/" assetClass={asset === 'farm' ? 'farms_land' : asset === 'recreational' ? 'waterfront' : asset === 'commercial' ? 'commercial' : 'residential'} area={initial.city && initial.city !== 'All' ? initial.city : ''} criteria={criteria} buttonLabel="Ask PRIME to watch this" />
        </div>
      ) : feed.live ? (
        <div>
          <p>{feed.capped ? 'A selection of active residential listings. This is not full MLS® access. Results are limited to 100 listings.' : <><strong>{feed.count.toLocaleString('en-CA')}</strong> active residential listing{feed.count === 1 ? '' : 's'}. This is not full MLS® access.</>}</p>
          {feed.listings.map(listing => (
            <article key={listing.id} className="sold-card" data-listing-card="true">
              <div>
                <p className="sold-price">{money(listing.listPrice)}</p>
                <p><Link href={'/listings/' + listing.id + '/'}>{listing.address || 'Address withheld by the seller'}</Link></p>
                <p>Listing brokerage: {listing.listOfficeName}</p>
                <p>{[listing.city, listing.beds == null ? null : listing.beds + ' bd', listing.baths == null ? null : listing.baths + ' ba', listing.propertyType].filter(Boolean).join(' · ')}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div role="alert" className="notice">
          <h2>{feed.available ? 'No active residential listings in this search.' : 'Active residential listings are unavailable.'}</h2>
          <p>{feed.error || 'This search did not return listings to show. This page is not showing sample listings.'}</p>
          {feed.available ? (
            <>
              <p>These filters are unchanged. You can save them, or choose a wider residential search.</p>
              <p><Link href={'/listings/?' + widen.toString()}>Widen this search</Link></p>
              <SaveSearch sourcePage="/listings/" area={initial.city && initial.city !== 'All' ? initial.city : ''} criteria={criteria || 'Active residential listings'} buttonLabel="Ask PRIME to watch this" />
            </>
          ) : null}
        </div>
      )}
      <section className="notice">
        <div className="eyebrow">A search with a next step</div>
        <h2>Let PRIME help narrow your search.</h2>
        <p>Share your criteria and ask our team about suitable properties.</p>
        <button type="button" onClick={() => setOpen(true)}>Help me find a property</button>
        {open && <LeadForm sourcePage="/listings" intent="buy" asset="residential" subject="Help finding a property" />}
      </section>
    </>
  );
}
