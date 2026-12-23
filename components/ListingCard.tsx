'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { listingCardAttribution } from '../lib/listing-attribution.mjs';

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
  return (
    <article className="listing-card" data-listing-card="true">
      <Link href={href} className="listing-card-link">
        <span className="listing-card-photo">
          <CardPhoto id={listing.id} photo={listing.photo} eager={eager} />
        </span>
        <span className="listing-card-body">
          <strong className="listing-card-price">{money(listing.listPrice, listing.transactionType)}</strong>
          {specs ? <span className="listing-card-specs">{specs}</span> : null}
          <span className="listing-card-address">{listing.address || 'Address withheld by the seller'}</span>
          {listing.city ? <span className="listing-card-city">{listing.city}</span> : null}
          <span className="listing-card-broker">{listingCardAttribution(listing)}</span>
        </span>
      </Link>
    </article>
  );
}
