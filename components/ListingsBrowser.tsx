'use client';

import { useMemo, useState } from 'react';
import { LeadForm } from './LeadForm';

const CITIES = ['All', 'London', 'Grand Bend', 'Bayfield', 'Exeter', 'Ilderton', 'Lucan', 'Ailsa Craig', 'Sarnia', 'St. Thomas', 'Chatham-Kent', 'Woodstock', 'Tillsonburg', 'Norfolk County', 'Oxford County', 'Perth County'];

export function ListingsBrowser({ initial }: { initial: Record<string, string> }) {
  const [filters, setFilters] = useState({
    q: initial.q || '',
    asset: initial.asset || 'All',
    city: initial.city || 'All',
    sort: initial.sort || 'updated',
    transaction: initial.transaction || 'sale',
    minPrice: initial.minPrice || '',
    maxPrice: initial.maxPrice || '',
    beds: initial.beds || '',
    baths: initial.baths || '',
    primeOnly: initial.primeOnly === 'true',
  });
  const [more, setMore] = useState(Boolean(initial.minPrice || initial.beds || initial.city));
  const [open, setOpen] = useState(false);
  const summary = useMemo(() => [
    ['Location / MLS / address', filters.q],
    ['Area', filters.city],
    ['Category', filters.asset],
    ['Sale or lease', filters.transaction],
    ['Minimum price', filters.minPrice],
    ['Maximum price', filters.maxPrice],
    ['Minimum bedrooms', filters.beds],
    ['Minimum bathrooms', filters.baths],
    ['PRIME listings only', filters.primeOnly ? 'Yes' : ''],
  ].filter(([, value]) => value && value !== 'All').map(([label, value]) => label + ': ' + value).join('\n'), [filters]);

  const update = (key: string, value: string | boolean) => setFilters(current => ({ ...current, [key]: value }));

  return (
    <>
      <div className="search-line">
        <label className="grow">Search properties
          <input aria-label="Search listings" value={filters.q} onChange={event => update('q', event.target.value)} placeholder="Address, city or postal code" />
        </label>
        <label>Sort results
          <select aria-label="Sort results" value={filters.sort} onChange={event => update('sort', event.target.value)}>
            <option value="updated">Recently updated</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </label>
        <button type="button" onClick={() => setMore(value => !value)}>{more ? 'Hide filters' : 'More filters'}</button>
        <button className="secondary" type="button" onClick={() => setFilters({ q: '', asset: 'All', city: 'All', sort: 'updated', transaction: 'sale', minPrice: '', maxPrice: '', beds: '', baths: '', primeOnly: false })}>Clear filters</button>
      </div>
      <div className="chips">
        {[['All', 'All properties'], ['residential', 'Residential'], ['commercial', 'Commercial'], ['farm', 'Farm & land'], ['recreational', 'Recreational']].map(([key, label]) => (
          <button key={key} type="button" className={filters.asset === key ? '' : 'secondary'} aria-pressed={filters.asset === key} onClick={() => update('asset', key)}>{label}</button>
        ))}
      </div>
      {more && (
        <div className="filter-grid">
          {[['minPrice', 'Minimum price'], ['maxPrice', 'Maximum price'], ['beds', 'Minimum bedrooms'], ['baths', 'Minimum bathrooms']].map(([key, label]) => (
            <label key={key}>{label}<input type="number" min="0" aria-label={label} value={filters[key as 'minPrice']} onChange={event => update(key, event.target.value)} /></label>
          ))}
          <label>City / municipality / county
            <select aria-label="City / municipality / county" value={filters.city} onChange={event => update('city', event.target.value)}>
              {CITIES.map(city => <option key={city}>{city}</option>)}
            </select>
          </label>
          <label>Sale or lease
            <select aria-label="Sale or lease" value={filters.transaction} onChange={event => update('transaction', event.target.value)}>
              <option value="sale">For sale</option>
              <option value="lease">For lease</option>
            </select>
          </label>
          <label className="check"><input type="checkbox" checked={filters.primeOnly} onChange={event => update('primeOnly', event.target.checked)} />PRIME listings only</label>
        </div>
      )}
      <section className="notice">
        <div className="eyebrow">A search with a next step</div>
        <h2>Let PRIME help narrow your search.</h2>
        <p>Share your criteria and ask our team about suitable properties. Your current filters will be included in your request.</p>
        <button type="button" onClick={() => setOpen(true)}>Help me find a property</button>
        {open && <LeadForm sourcePage="/listings" intent={filters.transaction === 'lease' ? 'rent' : 'buy'} asset={filters.asset === 'farm' ? 'farm' : filters.asset === 'commercial' ? 'commercial' : 'residential'} subject="Help finding a property" />}
      </section>
      <div role="alert" className="notice">
        <h2>Listings are temporarily unavailable.</h2>
        <p>The licensed display feed is not connected on this preview, so this page does not show other brokerages’ photos or listings. Call 519 473 9992 or send the search above.</p>
        {summary && <p>{summary}</p>}
      </div>
      <p>Each search displays up to 100 listings. Narrow your location, price or property filters to find more matches.</p>
    </>
  );
}
