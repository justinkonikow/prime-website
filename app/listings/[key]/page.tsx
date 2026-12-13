import Link from 'next/link';
import { pageMeta } from '../../../components/seo';
import { getActiveResidentialListing } from '../../../lib/active-listings.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../../../lib/vow-policy.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Listing | PRIME Real Estate',
  'An active residential listing from the licensed feed. This is not full MLS® access.',
  '/listings',
  false,
);

function money(value: number | null) {
  if (value == null) return 'Price not reported';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

export default async function ListingDetailPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const result = await getActiveResidentialListing(decodeURIComponent(key), { env: process.env });
  if (!result.available || !result.listing) {
    return (
      <main className="page">
        <p><Link href="/listings/">Back to listings</Link></p>
        <h1>Listing unavailable</h1>
        <p role="alert">{result.error || 'That listing is not available. This page is not showing a sample listing.'}</p>
        <p className="notice">{VOW_RELIABLE_NOTICE}</p>
        <p className="notice">{VOW_BONA_FIDE_NOTICE}</p>
        <p className="notice">{VOW_NOT_FULL_ACCESS_NOTICE}</p>
        <p className="notice">{VOW_COPYRIGHT_NOTICE}</p>
      </main>
    );
  }
  const listing = result.listing;
  return (
    <main className="page">
      <p><Link href="/listings/">Back to listings</Link></p>
      <div className="eyebrow">Active residential listing</div>
      <h1>{listing.address || 'Address withheld by the seller'}</h1>
      <p className="sold-price">{money(listing.listPrice)}</p>
      <p>Listing brokerage: {listing.listOfficeName}</p>
      <p>{[listing.city, listing.beds == null ? null : listing.beds + ' bd', listing.baths == null ? null : listing.baths + ' ba', listing.propertyType, listing.listAgentName].filter(Boolean).join(' · ')}</p>
      <p className="notice">{VOW_RELIABLE_NOTICE}</p>
      <p className="notice">{VOW_BONA_FIDE_NOTICE}</p>
      <p className="notice">{VOW_NOT_FULL_ACCESS_NOTICE}</p>
      <p className="notice">{VOW_COPYRIGHT_NOTICE}</p>
    </main>
  );
}
