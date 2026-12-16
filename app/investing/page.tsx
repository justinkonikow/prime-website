import { pageMeta } from '../../components/seo';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { GoogleReviewQuotes } from '../../components/GoogleReviewQuotes';
import { quotesFor } from '../../lib/review-quotes.mjs';

export const metadata = pageMeta(
  'Commercial and Income Property | PRIME Real Estate',
  'Ask PRIME about commercial property and income property in London and Southwestern Ontario. A specialist follows up.',
  '/investing',
);

export default function InvestingPage() {
  return (
    <main className="page narrow">
      <div className="eyebrow">Investing</div>
      <h1>Commercial and income property.</h1>
      <p>Tell PRIME what the property needs to do: a purchase, a lease, or an income property in London or Southwestern Ontario.</p>
      <GoogleReviewQuotes quotes={quotesFor('commercial')} />
      <SpecialistInquiry sourcePage="/investing/" assetClass="commercial" heading="Ask about commercial and income property" showAgreement />
    </main>
  );
}
