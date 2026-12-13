import Link from 'next/link';
import { pageMeta } from '../../components/seo';

export const metadata = pageMeta(
  'Selling Your Property | PRIME Real Estate',
  'Get a valuation, a marketing strategy, and guidance from a local PRIME agent.',
  '/sellers',
);

const steps = [
  ['01', 'Understand the market', 'Your agent reviews comparable properties and your home’s condition.'],
  ['02', 'Build the presentation', 'Prepare photography, video, positioning, and a launch plan suited to your property.'],
  ['03', 'Manage the sale', 'Get guidance through showings, negotiations, and closing.'],
];

export default function SellersPage() {
  return (
    <main className="page">
      <div className="eyebrow">Sell with PRIME</div>
      <h1>Start with a clear plan for your property.</h1>
      <p>Get a valuation, a marketing strategy, and guidance from a local PRIME agent.</p>
      <div className="filter-grid">
        {steps.map(([number, title, body]) => (
          <section className="notice" key={number}>
            <div className="eyebrow">{number}</div>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
      </div>
      <Link className="button" href="/home-valuation">Request a home valuation</Link>
      <Link className="button secondary" href="/contact">Talk to a selling agent</Link>
    </main>
  );
}
