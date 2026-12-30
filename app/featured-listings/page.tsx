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

const TABS = [
  { id: 'all', label: 'All Featured', href: '/featured-listings/' },
  { id: 'luxury', label: 'Luxury & Estates', href: '/featured-listings/?collection=luxury' },
  { id: 'waterfront', label: 'Waterfront', href: '/featured-listings/?collection=waterfront' },
  { id: 'residential', label: 'Residential', href: '/featured-listings/?asset=residential' },
  { id: 'farm', label: 'Farms & Rural', href: '/featured-listings/?asset=farm' },
  { id: 'commercial', label: 'Commercial', href: '/featured-listings/?asset=commercial' },
];

function chosen(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : '';
}

function activeTab(collection: string, asset: string) {
  if (collection === 'luxury' || collection === 'waterfront') return collection;
  if (asset === 'residential' || asset === 'farm' || asset === 'commercial') return asset;
  return 'all';
}

export default async function FeaturedListingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const initial = Object.fromEntries(Object.entries(query).map(([key, value]) => [key, Array.isArray(value) ? value[0] || '' : value || '']));
  delete initial.primeOnly;
  const collection = chosen(query.collection);
  const asset = collection === 'waterfront' ? 'recreational' : collection === 'luxury' ? 'all' : (chosen(query.asset) || 'all');
  const transaction = chosen(query.transaction) || 'all';
  const search = {
    ...initial,
    asset,
    transaction,
    primeOnly: true,
    ...(collection === 'luxury' ? { minPrice: initial.minPrice || '1000000' } : {}),
  };
  const feed = await searchActiveListings(search, { env: process.env });
  const listings = Array.isArray(feed.listings) ? feed.listings : [];
  const filtered = Boolean(initial.q || collection || (asset && asset !== 'all') || (transaction && transaction !== 'all') || (initial.city && initial.city !== 'All'));
  const tab = activeTab(collection, asset);
  return (
    <main className="page featured-listings-page">
      <section className="featured-hero">
        <img src="/images/areas/area-london.jpg" alt="Downtown London streetscape photographed by PRIME Media" />
        <div className="featured-hero-copy">
          <div className="eyebrow">PRIME Real Estate Brokerage</div>
          <h1>PRIME Featured Listings</h1>
          <p>Active residential, commercial, farm, and lease properties listed by PRIME Real Estate Brokerage. A quieter edit of homes, estates, waterfront, and land represented by our brokerage.</p>
          <p><Link href="/listings/?view=map">Map Search</Link></p>
        </div>
      </section>
      <nav className="featured-tabs" aria-label="Featured asset class">
        {TABS.map(item => (
          <Link key={item.id} href={item.href} aria-current={tab === item.id ? 'page' : undefined}>{item.label}</Link>
        ))}
      </nav>
      {listings.length || filtered ? (
        <ListingsBrowser initial={{ ...initial, asset, transaction, ...(collection === 'luxury' ? { minPrice: search.minPrice } : {}) }} feed={feed} action="/featured-listings/" primeOnly />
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
