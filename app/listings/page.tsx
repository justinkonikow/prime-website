import { pageMeta } from '../../components/seo';
import { ListingsBrowser } from '../../components/ListingsBrowser';
import { searchActiveListings } from '../../lib/active-listings.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../../lib/vow-policy.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Property Search | PRIME Real Estate',
  'Search active residential listings across Southwestern Ontario and beyond. Showing current listings from Ontario brokerages. Create a free account to see recently sold prices.',
  '/listings',
);

function chosen(value: string | undefined) {
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

export default async function ListingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const initial = Object.fromEntries(Object.entries(query).map(([key, value]) => [key, Array.isArray(value) ? value[0] || '' : value || '']));
  delete initial.primeOnly;
  const q = chosen(initial.q);
  const city = chosen(initial.city);
  const browseCity = !q && (!city || city === 'All') ? 'London' : city;
  const asset = chosen(initial.asset) || (q ? 'all' : 'residential');
  const transaction = chosen(initial.transaction) || (q ? 'all' : 'sale');
  const search = { ...initial, city: browseCity, asset, transaction };
  const offFeed = asset === 'recreational';
  const feed = offFeed
    ? { available: true, live: false, count: 0, listings: [], error: null, capped: false, reason: 'kept' }
    : await searchActiveListings(search, { env: process.env });
  return (
    <main className="page">
      <div className="eyebrow">Property search</div>
      <h1>Find your place in Southwestern Ontario.</h1>
      <p>Search active listings across Southwestern Ontario and beyond. Popular areas are a start, and more areas are on the communities page.</p>
      <ListingsBrowser initial={search} feed={feed} />
      <div className="fine-print">
        <p>{VOW_RELIABLE_NOTICE}</p>
        <p>{VOW_BONA_FIDE_NOTICE}</p>
        <p>{VOW_NOT_FULL_ACCESS_NOTICE}</p>
        <p>{VOW_COPYRIGHT_NOTICE}</p>
      </div>
    </main>
  );
}
