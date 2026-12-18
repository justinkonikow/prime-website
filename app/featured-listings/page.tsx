import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { ListingsBrowser } from '../../components/ListingsBrowser';
import { searchActiveResidential } from '../../lib/active-listings.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../../lib/vow-policy.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'PRIME Featured Listings | PRIME Real Estate',
  'Active properties listed by PRIME Real Estate Brokerage. Search the full market on the main listings page.',
  '/featured-listings',
);

export default async function FeaturedListingsPage() {
  const feed = await searchActiveResidential({ primeOnly: true }, { env: process.env });
  const listings = Array.isArray(feed.listings) ? feed.listings : [];
  return (
    <main className="page">
      <div className="eyebrow">PRIME Real Estate Brokerage</div>
      <h1>PRIME Featured Listings</h1>
      <p>Active properties listed by PRIME Real Estate Brokerage. Looking for the full market? Search active listings from every brokerage on our <Link href="/listings/">main listings page</Link>.</p>
      {listings.length ? (
        <ListingsBrowser initial={{ asset: 'residential', transaction: 'sale' }} feed={feed} />
      ) : (
        <div role="status" className="notice">
          <p>Our newest brokerage listings are being synced to this feed. In the meantime, browse all active listings across the market or reach out and our team will send you PRIME&apos;s current inventory directly.</p>
          <p>
            <Link className="button" href="/listings/">Browse all listings</Link>
            {' '}
            <Link className="button secondary" href="/contact/">Contact PRIME</Link>
          </p>
        </div>
      )}
      <div className="fine-print">
        <p>{VOW_RELIABLE_NOTICE}</p>
        <p>{VOW_BONA_FIDE_NOTICE}</p>
        <p>{VOW_NOT_FULL_ACCESS_NOTICE}</p>
        <p>{VOW_COPYRIGHT_NOTICE}</p>
      </div>
    </main>
  );
}
