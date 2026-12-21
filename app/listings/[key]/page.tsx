import Link from 'next/link';
import { redirect } from 'next/navigation';
import { pageMeta } from '../../../components/seo';
import { ListingActions } from '../../../components/ListingActions';
import { ListingGallery, ListingMobileBar } from '../../../components/ListingGallery';
import { BackToListings } from '../../../components/BackToListings';
import { SoldPrompt } from '../../../components/SoldPrompt';
import { ListingFacts, listingMoney } from '../../../components/ListingFacts';
import { MortgageEstimate } from '../../../components/MortgageEstimate';
import { ViewGate } from '../../../components/ViewGate';
import { fetchListingPhotos, getActiveResidentialListing, searchActiveResidential } from '../../../lib/active-listings.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';
import { listingAreaFallback, lookupRedirect } from '../../../lib/seo-catalog.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../../../lib/vow-policy.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Listing | PRIME Real Estate',
  'An active residential listing. Showing current listings from Ontario brokerages.',
  '/listings',
  false,
);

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

function safeFrom(value: string) {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('://')) return '';
  if (value.length > 240 || /[\s\\]/.test(value)) return '';
  return value;
}

export default async function ListingDetailPage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { key } = await params;
  const query = await searchParams;
  const from = safeFrom(typeof query.from === 'string' ? query.from : '');
  const decoded = decodeURIComponent(key);
  const mapped = lookupRedirect('/listings/' + decoded);
  if (mapped) redirect(mapped);
  const fallback = listingAreaFallback('/listings/' + decoded);
  let result: Awaited<ReturnType<typeof getActiveResidentialListing>>;
  try {
    result = await getActiveResidentialListing(decoded, { env: process.env });
  } catch {
    if (fallback) redirect(fallback);
    result = { available: false, listing: null, error: 'That listing is not available.' } as Awaited<ReturnType<typeof getActiveResidentialListing>>;
  }
  if ((!result.available || !result.listing) && fallback) redirect(fallback);
  if (!result.available || !result.listing) {
    return (
      <main className="page" data-listing-state="unavailable">
        <p><BackToListings from={from} /></p>
        <h1>Listing unavailable</h1>
        <p role="alert">{result.error || 'This listing is not available to show. Go back to search and open another home.'}</p>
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
  const specialist = specialistArea('residential');
  return (
    <main className="page listing-detail">
      <p><BackToListings from={from} /></p>
      <ListingFacts listing={listing} part="header" />
      {photos.length ? (
        <ListingGallery photos={photos} />
      ) : (
        <p className="notice">Photos appear here when the public feed includes them for this listing.</p>
      )}
      <ListingFacts listing={listing} part="details" />
      <ListingActions
        listingId={listing.id}
        city={listing.city || ''}
        address={listing.address || ''}
        specialist={specialist}
      />
      {listing.transactionType !== 'For Lease' && listing.transactionType !== 'For Sale or Lease' && listing.listPrice != null ? (
        <MortgageEstimate price={listing.listPrice} />
      ) : null}
      <SoldPrompt area={listing.city || ''} />
      <ViewGate />
      <section>
        <h2>Similar active listings</h2>
        {similar.length ? similar.map((row: { id: string; address: string | null; city: string | null; listPrice: number | null; listOfficeName: string }) => (
          <article key={row.id} className="sold-card" data-listing-card="true">
            <div>
              <p className="sold-price">{listingMoney(row.listPrice)}</p>
              <p><Link href={'/listings/' + row.id + '/'}>{row.address || 'Address withheld by the seller'}</Link></p>
              <p>Listing brokerage: {row.listOfficeName}</p>
              <p>{row.city}</p>
            </div>
          </article>
        )) : <p>No other active listings were returned for this area.</p>}
      </section>
      <Notices />
      <ListingMobileBar />
    </main>
  );
}
