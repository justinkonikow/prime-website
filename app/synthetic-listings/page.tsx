import { notFound } from 'next/navigation';
import { ListingCard } from '../../components/ListingCard';

export const dynamic = 'force-dynamic';

const CARDS = [
  { id: 'SYNTH-CARD-1', address: '18 Synthetic Crescent', city: 'Synthetic City', listPrice: 500000, beds: 3, baths: 2, propertyType: 'Residential', propertySubType: 'Detached', transactionType: 'For Sale', listOfficeName: 'Synthetic Brokerage', photo: '/images/homepage/asset-residential.jpg' },
  { id: 'SYNTH-CARD-2', address: '42 Example Lane', city: 'Synthetic City', listPrice: 749000, beds: 4, baths: 3, propertyType: 'Residential', propertySubType: 'Detached', transactionType: 'For Sale', listOfficeName: 'Synthetic Brokerage', photo: '/images/areas/area-byron.jpg' },
  { id: 'SYNTH-CARD-3', address: '7 Sample Court', city: 'Synthetic City', listPrice: 625000, beds: 3, baths: 2, propertyType: 'Residential', propertySubType: 'Townhouse', transactionType: 'For Sale', listOfficeName: 'Synthetic Brokerage', photo: '/images/areas/sellers-hero.jpg' },
  { id: 'SYNTH-CARD-4', address: '90 Fixture Road', city: 'Synthetic City', listPrice: 415000, beds: 2, baths: 1, propertyType: 'Residential', propertySubType: 'Condo', transactionType: 'For Sale', listOfficeName: 'Synthetic Brokerage', photo: '/images/homepage/asset-luxury.jpg' },
  { id: 'SYNTH-CARD-5', address: '3 Placeholder Drive', city: 'Synthetic City', listPrice: 880000, beds: 5, baths: 4, propertyType: 'Residential', propertySubType: 'Detached', transactionType: 'For Sale', listOfficeName: 'Synthetic Brokerage', photo: '/images/homepage/hero-glendon-twilight.jpg' },
  { id: 'SYNTH-CARD-6', address: '11 Madeup Street', city: 'Synthetic City', listPrice: 359000, beds: 2, baths: 2, propertyType: 'Residential', propertySubType: 'Townhouse', transactionType: 'For Sale', listOfficeName: 'Synthetic Brokerage', photo: '/images/homepage/asset-new-development.jpg' },
];

export default function SyntheticListingsPage() {
  if (process.env.PRIME_SYNTHETIC_LISTING !== '1') notFound();
  return (
    <main className="page" data-synthetic-listings="true">
      <h1>Synthetic listing cards</h1>
      <p>These cards use made-up addresses and local photos for layout checks.</p>
      <div className="listing-card-grid">
        {CARDS.map((listing, index) => (
          <ListingCard key={listing.id} listing={listing} href="/synthetic-listing/" eager={index < 6} />
        ))}
      </div>
    </main>
  );
}
