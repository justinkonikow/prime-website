import { pageMeta } from '../../components/seo';
import { ListingsBrowser } from '../../components/ListingsBrowser';

export const metadata = pageMeta(
  'Property Search | PRIME Real Estate',
  'Search available listings by address, city or postal code.',
  '/listings',
);

export default async function ListingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const initial = Object.fromEntries(Object.entries(query).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value || '']));
  return (
    <main className="page">
      <div className="eyebrow">Live property search</div>
      <h1>Find your place in Southwestern Ontario.</h1>
      <p>Search available listings by address, city or postal code.</p>
      <div className="notice">MLS® · TRREB. Information herein is deemed reliable but is not guaranteed accurate by the Toronto Regional Real Estate Board. This site may only be used by consumers that have a bona fide interest in the purchase, sale, or lease of real estate and may not be used for any commercial or other purpose.</div>
      <ListingsBrowser initial={initial} />
    </main>
  );
}
