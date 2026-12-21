import Link from 'next/link';
import { LeadForm } from '../../components/LeadForm';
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
      <p><Link href="/blog">Read the PRIME blog</Link></p>
      <div className="notice">
        <h2>Request a market update</h2>
        <p>Send this form. The PRIME team will reply about your neighbourhood.</p>
        <LeadForm sourcePage="/market-insights/" intent="general" kind="market" subject="Market update request" />
        <p><a href="tel:+15194739992">Or call 519-473-9992</a></p>
      </div>
    </main>
  );
}
