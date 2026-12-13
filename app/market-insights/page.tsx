import Link from 'next/link';
import { pageMeta } from '../../components/seo';

export const metadata = pageMeta(
  'Market Insights | PRIME Real Estate',
  'Read PRIME’s published articles or request a market update for your neighbourhood.',
  '/market-insights',
);

export default function InsightsPage() {
  return (
    <main className="page">
      <div className="eyebrow">Market insights</div>
      <h1>A local perspective on your next move.</h1>
      <p>Read PRIME’s published articles or request a market update for your neighbourhood.</p>
      <Link className="button" href="/blog">Read the PRIME blog</Link>
      <Link className="button secondary" href="/contact">Request a market update</Link>
      <div className="notice">
        <h2>Want to know what is happening on your block?</h2>
        <p>We can help you interpret asking prices, recent activity, and comparable properties.</p>
        <a href="tel:+15194739992">Call 519 473 9992</a>
      </div>
    </main>
  );
}
