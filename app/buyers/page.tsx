import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { HomeSearch } from '../../components/HomeSearch';

export const metadata = pageMeta(
  'Buying a Home in Southwestern Ontario | PRIME Real Estate',
  'Search homes for sale across Southwestern Ontario, then open a free account when you want sold prices.',
  '/buyers',
);

export default function BuyersPage() {
  return (
    <main className="page narrow form-page">
      <div className="eyebrow">Buyers</div>
      <h1>Search homes, then see sold prices with a free account.</h1>
      <p>Start with the search. Active listings stay open. Sold prices stay behind a free account.</p>
      <HomeSearch status="Search PRIME's current listings, or ask our team to look for you." showValue={false} />
      <p>
        <Link className="button" href="/account/?intent=sold">Create free account</Link>
        {' '}
        <Link className="button secondary" href="/account/">Log in</Link>
      </p>
    </main>
  );
}
