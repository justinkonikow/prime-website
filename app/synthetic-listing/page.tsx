import { notFound } from 'next/navigation';
import { ListingActions } from '../../components/ListingActions';
import { ListingFacts } from '../../components/ListingFacts';
import { ListingGallery, ListingMobileBar } from '../../components/ListingGallery';
import { MortgageEstimate } from '../../components/MortgageEstimate';
import { SoldPrompt } from '../../components/SoldPrompt';
import { specialistArea } from '../../lib/specialist-routing.mjs';

export const dynamic = 'force-dynamic';

const PHOTOS = [
  '/images/homepage/asset-residential.jpg',
  '/images/homepage/asset-luxury.jpg',
  '/images/homepage/hero-glendon-twilight.jpg',
  '/images/homepage/asset-recreational.jpg',
  '/content/ln-1.jpg',
  '/content/ln-2.jpg',
  '/content/ln-3.jpg',
];

const LISTING = {
  id: 'SYNTH-R42',
  listingId: 'SYNTH-1001',
  address: '18 Synthetic Crescent',
  listPrice: 500000,
  listOfficeName: 'Synthetic Brokerage',
  city: 'Synthetic City',
  beds: 3,
  baths: 2,
  propertyType: 'Residential',
  propertySubType: 'Detached',
  transactionType: 'For Sale',
  listAgentName: null,
  status: 'Active',
};

export default function SyntheticListingPage() {
  if (process.env.PRIME_SYNTHETIC_LISTING !== '1') notFound();
  const specialist = specialistArea('residential');
  return (
    <main className="page listing-detail" data-synthetic-listing="true">
      <p><a href="/listings/">Back to search</a></p>
      <ListingFacts listing={LISTING} part="header" />
      <ListingGallery photos={PHOTOS} />
      <ListingFacts listing={LISTING} part="details" />
      <ListingActions
        listingId={LISTING.id}
        city={LISTING.city}
        address={LISTING.address}
        specialist={specialist}
      />
      <MortgageEstimate price={LISTING.listPrice} />
      <SoldPrompt area={LISTING.city} />
      <ListingMobileBar />
    </main>
  );
}
