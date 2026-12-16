import { pageMeta } from '../../components/seo';
import { ListingsBrowser } from '../../components/ListingsBrowser';
import { searchActiveResidential } from '../../lib/active-listings.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../../lib/vow-policy.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Property Search | PRIME Real Estate',
  'Search active residential listings across Southwestern Ontario and beyond. Showing current listings from Ontario brokerages. Create a free account to see recently sold prices.',
  '/listings',
);

export default async function ListingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const initial = Object.fromEntries(Object.entries(query).map(([key, value]) => [key, Array.isArray(value) ? value[0] || '' : value || '']));
  const asset = initial.asset || 'residential';
  const transaction = initial.transaction || 'sale';
  const offFeed = asset === 'commercial' || asset === 'farm' || asset === 'recreational' || transaction === 'lease';
  const feed = offFeed
    ? { available: true, live: false, count: 0, listings: [], error: null, capped: false, reason: 'kept' }
    : await searchActiveResidential({ ...initial, asset: 'residential', transaction: 'sale' }, { env: process.env });
  return (
    <main className="page">
      <div className="eyebrow">Residential listings</div>
      <h1>Find your place in Southwestern Ontario.</h1>
      <p>Search active residential listings across Southwestern Ontario and beyond. Popular areas are a start, and more areas are on the communities page. Rows without a listing brokerage are hidden.</p>
      <ListingsBrowser initial={initial} feed={feed} />
      <div className="fine-print">
        <p>{VOW_RELIABLE_NOTICE}</p>
        <p>{VOW_BONA_FIDE_NOTICE}</p>
        <p>{VOW_NOT_FULL_ACCESS_NOTICE}</p>
        <p>{VOW_COPYRIGHT_NOTICE}</p>
      </div>
    </main>
  );
}
