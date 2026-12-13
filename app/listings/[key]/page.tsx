import Link from 'next/link';
import { pageMeta } from '../../../components/seo';
import { ListingActions } from '../../../components/ListingActions';
import { fetchListingPhotos, getActiveResidentialListing, searchActiveResidential } from '../../../lib/active-listings.mjs';
import { resolveSpecialist } from '../../../lib/specialist-routing.mjs';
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

function Notices() {
  return (
    <>
      <p className="notice">{VOW_RELIABLE_NOTICE}</p>
      <p className="notice">{VOW_BONA_FIDE_NOTICE}</p>
      <p className="notice">{VOW_NOT_FULL_ACCESS_NOTICE}</p>
      <p className="notice">{VOW_COPYRIGHT_NOTICE}</p>
    </>
  );
}

export default async function ListingDetailPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const decoded = decodeURIComponent(key);
  const result = await getActiveResidentialListing(decoded, { env: process.env });
  if (!result.available || !result.listing) {
    return (
      <main className="page">
        <p><Link href="/listings/">Back to listings</Link></p>
        <h1>Listing unavailable</h1>
        <p role="alert">{result.error || 'That listing is not available. This page is not showing a sample listing.'}</p>
        <Notices />
      </main>
    );
  }
  const listing = result.listing;
  const photos = await fetchListingPhotos(decoded, { env: process.env });
  const similarFeed = listing.city
    ? await searchActiveResidential({ city: listing.city, asset: 'residential', transaction: 'sale' }, { env: process.env })
    : null;
  const similar = (similarFeed?.listings || []).filter((row: { id: string }) => row.id !== listing.id).slice(0, 3);
  const specialist = resolveSpecialist('residential', listing.city || '');
  return (
    <main className="page listing-detail">
      <p><Link href="/listings/">Back to listings</Link></p>
      <div className="eyebrow">Active residential listing</div>
      <h1>{listing.address || 'Address withheld by the seller'}</h1>
      <p className="sold-price">{money(listing.listPrice)}</p>
      <p>Listing brokerage: {listing.listOfficeName}</p>
      <p>{[listing.city, listing.beds == null ? null : listing.beds + ' bd', listing.baths == null ? null : listing.baths + ' ba', listing.propertyType, listing.listAgentName].filter(Boolean).join(' · ')}</p>
      {photos.length ? (
        <div className="listing-gallery">
          {photos.map(src => <img key={src} src={src} alt="" />)}
        </div>
      ) : (
        <p className="notice">Photos appear here when the public feed includes them for this listing.</p>
      )}
      <ListingActions
        listingId={listing.id}
        city={listing.city || ''}
        address={listing.address || ''}
        specialist={{ name: specialist.name, email: specialist.email, slug: specialist.slug, placeholder: specialist.placeholder }}
      />
      <section>
        <h2>Similar active listings</h2>
        {similar.length ? similar.map((row: { id: string; address: string | null; city: string | null; listPrice: number | null; listOfficeName: string }) => (
          <article key={row.id} className="sold-card">
            <div>
              <p className="sold-price">{money(row.listPrice)}</p>
              <p><Link href={'/listings/' + row.id + '/'}>{row.address || 'Address withheld by the seller'}</Link></p>
              <p>Listing brokerage: {row.listOfficeName}</p>
              <p>{row.city}</p>
            </div>
          </article>
        )) : <p>No other displayable active listings were returned for this area.</p>}
      </section>
      <Notices />
    </main>
  );
}
