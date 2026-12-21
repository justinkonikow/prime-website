import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { ListingsBrowser } from '../../components/ListingsBrowser';
import { searchActiveListings } from '../../lib/active-listings.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../../lib/vow-policy.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'PRIME Featured Listings | PRIME Real Estate',
  'Active residential, commercial, farm, and lease properties listed by PRIME Real Estate Brokerage.',
  '/featured-listings',
);

function chosen(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : '';
}

export default async function FeaturedListingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const initial = Object.fromEntries(Object.entries(query).map(([key, value]) => [key, Array.isArray(value) ? value[0] || '' : value || '']));
  delete initial.primeOnly;
  const asset = chosen(query.asset) || 'all';
  const transaction = chosen(query.transaction) || 'all';
  const search = { ...initial, asset, transaction, primeOnly: true };
  const feed = await searchActiveListings(search, { env: process.env });
  const listings = Array.isArray(feed.listings) ? feed.listings : [];
  const filtered = Boolean(initial.q || (asset && asset !== 'all') || (transaction && transaction !== 'all') || (initial.city && initial.city !== 'All'));
  return (
    <main className="page">
      <div className="eyebrow">PRIME Real Estate Brokerage</div>
      <h1>PRIME Featured Listings</h1>
      <p>Active residential, commercial, farm, and lease properties listed by PRIME Real Estate Brokerage. Looking for the full market? Search active listings from every brokerage on our <Link href="/listings/">main listings page</Link>.</p>
      {listings.length || filtered ? (
        <ListingsBrowser initial={{ ...initial, asset, transaction }} feed={feed} action="/featured-listings/" primeOnly />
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
