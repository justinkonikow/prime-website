import Link from 'next/link';
import { SpecialistInquiry } from './SpecialistInquiry';

export function BlogLeadCapture({ sourcePage }: { sourcePage: string }) {
  return (
    <section className="blog-lead" aria-labelledby="blog-lead-heading">
      <div className="eyebrow">Talk with PRIME</div>
      <h2 id="blog-lead-heading">Ask for a consultation, a home valuation, or a buyer guide.</h2>
      <p>Share what you are planning. A PRIME specialist follows up by email. You can also start with a home valuation or the buyer guide.</p>
      <p className="blog-lead-links">
        <Link href="/home-valuation/">Request a home valuation</Link>
        <Link href="/buyers/">Open the buyer guide</Link>
      </p>
      <SpecialistInquiry
        sourcePage={sourcePage}
        assetClass="residential"
        heading="Request a consultation"
        showAgreement
        submitLabel="Request a consultation"
      />
    </section>
  );
}
