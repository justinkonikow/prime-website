'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { listingCardAttribution } from '../lib/listing-attribution.mjs';
import { listingOpenHouseLine } from '../lib/open-house.mjs';
import { readFavouriteIds, toggleFavouriteId } from '../lib/saved-homes.mjs';

export type ListingCardData = {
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
  photo?: string | null;
  status?: string | null;
  daysOnMarket?: number | null;
  buildingAreaTotal?: number | null;
  openHouse?: boolean;
  openHouses?: Array<{ date: string; start: string; end: string }>;
};

function money(value: number | null, transactionType?: string | null) {
  if (value == null) return 'Price not reported';
  const formatted = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
  return transactionType === 'For Lease' || transactionType === 'For Sale or Lease' ? formatted + '/mo' : formatted;
}

function usablePhoto(value?: string | null) {
  if (!value) return '';
  if (value.startsWith('/') || value.startsWith('https://')) return value;
  return '';
}

export function listingSpecs(listing: Pick<ListingCardData, 'beds' | 'baths' | 'propertyType' | 'propertySubType' | 'transactionType'>) {
  const type = listing.propertySubType || listing.propertyType;
  const lease = listing.transactionType === 'For Lease' || listing.transactionType === 'For Sale or Lease' ? 'For Lease' : null;
  return [
    listing.beds == null ? null : listing.beds + (listing.beds === 1 ? ' Bed' : ' Beds'),
    listing.baths == null ? null : listing.baths + (listing.baths === 1 ? ' Bath' : ' Baths'),
    type,
    lease,
  ].filter(Boolean).join(' · ');
}

function statusPills(listing: ListingCardData) {
  const lease = listing.transactionType === 'For Lease' || listing.transactionType === 'For Sale or Lease';
  const pills = [lease ? 'For Lease' : 'For Sale'];
  if (listing.daysOnMarket != null && listing.daysOnMarket <= 7) pills.push('New');
  else if (listing.daysOnMarket != null) pills.push(listing.daysOnMarket + 'd');
  return pills;
}

function CardPhoto({ id, photo, eager }: { id: string; photo?: string | null; eager: boolean }) {
  const initial = usablePhoto(photo);
  const [src, setSrc] = useState(initial);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (initial || !id) return undefined;
    let cancelled = false;
    fetch('/api/listing-photo/?key=' + encodeURIComponent(id))
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        if (!cancelled && data && typeof data.photo === 'string') {
          const next = usablePhoto(data.photo);
          if (next) setSrc(next);
          else setFailed(true);
        } else if (!cancelled) {
          setFailed(true);
        }
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [id, initial]);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span className={failed || !id ? 'listing-card-fallback' : 'listing-card-shimmer'} aria-hidden="true">
      {failed || !id ? 'Photo unavailable' : ''}
    </span>
  );
}

export function SaveHeart({ listingId }: { listingId: string }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    setSaved(readFavouriteIds().includes(listingId));
    const sync = () => setSaved(readFavouriteIds().includes(listingId));
    window.addEventListener('prime-favourites', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('prime-favourites', sync);
      window.removeEventListener('storage', sync);
    };
  }, [listingId]);

  async function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const next = toggleFavouriteId(listingId);
    setSaved(next);
    window.dispatchEvent(new Event('prime-favourites'));
    if (!document.cookie.split(';').some(part => part.trim().startsWith('prime_consumer='))) return;
    try {
      await fetch('/api/account/saved/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ listingKey: listingId, remove: !next }),
      });
    } catch {
      /* Signed-out visitors keep the home in this browser. */
    }
  }

  return (
    <button
      type="button"
      className={saved ? 'listing-card-save is-saved' : 'listing-card-save'}
      aria-pressed={saved}
      aria-label={saved ? 'Remove saved home' : 'Save home'}
      onClick={toggle}
    >
      <span aria-hidden="true">{saved ? '♥' : '♡'}</span>
    </button>
  );
}

export function ListingCard({
  listing,
  href,
  eager = false,
}: {
  listing: ListingCardData;
  href: string;
  eager?: boolean;
}) {
  const specs = listingSpecs(listing);
  const pills = statusPills(listing);
  const openHouse = listingOpenHouseLine(listing);
  return (
    <article className="listing-card" data-listing-card="true">
      <div className="listing-card-photo">
        <Link href={href} className="listing-card-photo-link" aria-label={listing.address || 'View listing'}>
          <CardPhoto id={listing.id} photo={listing.photo} eager={eager} />
        </Link>
        <span className="listing-card-pills">
          {pills.map(pill => <span key={pill}>{pill}</span>)}
        </span>
        <SaveHeart listingId={listing.id} />
      </div>
      <Link href={href} className="listing-card-link">
        <span className="listing-card-body">
          <strong className="listing-card-price">{money(listing.listPrice, listing.transactionType)}</strong>
          {specs ? <span className="listing-card-specs">{specs}</span> : null}
          <span className="listing-card-address">{listing.address || 'Address withheld by the seller'}</span>
          {listing.city ? <span className="listing-card-city">{listing.city}</span> : null}
          {openHouse ? <span className="listing-card-open-house">{openHouse}</span> : null}
          <span className="listing-card-broker">{listingCardAttribution(listing)}</span>
        </span>
      </Link>
    </article>
  );
}
