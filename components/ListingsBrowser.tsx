'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LeadForm } from './LeadForm';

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
        <input type="hidden" name="asset" value="residential" />
        <input type="hidden" name="transaction" value="sale" />
        <button type="submit">Search</button>
      </form>
      <p>Active residential sales only. One search shows at most 100 listings. Commercial, farm, recreational and lease listings are not on this feed. {asset !== 'residential' || transaction !== 'sale' ? 'Those categories are not requested from the feed.' : ''}</p>
      {feed.live ? (
        <div>
          <p><strong>{feed.count.toLocaleString('en-CA')}</strong> displayable residential listing{feed.count === 1 ? '' : 's'}. This is not full MLS® access.{feed.capped ? ' Results are limited to 100 listings.' : ''}</p>
          {feed.listings.map(listing => (
            <article key={listing.id} className="sold-card">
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
          <h2>{feed.available ? 'No displayable residential listings.' : 'Active residential listings are unavailable.'}</h2>
          <p>{feed.error || 'The licensed feed did not return displayable rows. This page is not showing sample listings and is not claiming a live MLS® feed.'}</p>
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
