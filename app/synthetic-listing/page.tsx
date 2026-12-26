import { notFound } from 'next/navigation';
import { ListingDetailView } from '../../components/ListingDetailView';
import { specialistArea } from '../../lib/specialist-routing.mjs';
import { SYNTHETIC_PHOTOS, syntheticDetailListing, syntheticSimilarListings } from '../../lib/synthetic-listing.mjs';

export const dynamic = 'force-dynamic';

export default function SyntheticListingPage() {
  if (process.env.PRIME_SYNTHETIC_LISTING !== '1') notFound();
  const listing = syntheticDetailListing();
  return (
    <div data-synthetic-listing="true">
      <ListingDetailView
        listing={listing}
        photos={SYNTHETIC_PHOTOS}
        similar={syntheticSimilarListings()}
        specialist={specialistArea('residential')}
        back={<p><a href="/listings/">Back to search</a></p>}
      />
    </div>
  );
}
