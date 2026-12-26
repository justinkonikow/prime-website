import { redirect } from 'next/navigation';
import { pageMeta } from '../../../components/seo';
import { BackToListings } from '../../../components/BackToListings';
import { ListingDetailView } from '../../../components/ListingDetailView';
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
  return (
    <ListingDetailView
      listing={listing}
      photos={photos}
      similar={similar}
      specialist={specialistArea('residential')}
      back={<p><BackToListings from={from} /></p>}
      notices={<Notices />}
    />
  );
}
