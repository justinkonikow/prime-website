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
      <h1>Find your next home across Southwestern Ontario.</h1>
      <p>Search active listings from brokerages across Ontario on the list or map. Create a free account anytime to compare sold prices, or ask a PRIME specialist to watch your search for you.</p>
      <img className="buyers-hero" src="/images/areas/area-london.jpg" alt="Downtown London streetscape photographed by PRIME Media" />
      <HomeSearch status="Search active listings from brokerages across Ontario, or ask our team to look for you." showValue={false} />
      <h2>How a PRIME search works</h2>
      <ul className="what-you-get">
        <li>Search active homes by community, then open a listing for photos, price, and the listing brokerage.</li>
        <li>Ask PRIME to watch a search. A specialist emails you. It is not an automated alert.</li>
        <li>Create a free account when you want recently sold prices for a home you are comparing.</li>
      </ul>
      <p>
        <Link className="button" href="/account/?intent=sold">Create free account</Link>
        {' '}
        <Link className="button secondary" href="/account/">Log in</Link>
      </p>
      <p><Link href="/communities/">Browse communities</Link> · <Link href="/home-valuation/">What&apos;s my home worth?</Link></p>
      <p className="what-next">A PRIME specialist reviews your request and follows up within one business day.</p>
    </main>
  );
}