import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { ReviewsBlock } from '../../components/ReviewsBlock';
import { pageByPath } from '../../lib/seo-catalog.mjs';

const page = pageByPath('/testimonials/');

export const metadata = pageMeta(
  page?.title || 'Testimonials | PRIME Real Estate',
  '5.0 from 142 Google reviews. Read PRIME Real Estate Brokerage reviews on Google.',
  '/testimonials/',
  Boolean(page?.copyApproved),
);

export default function TestimonialsPage() {
  return (
    <main className="page">
      <p className="eyebrow">Client notes</p>
      <h1>What clients say after working with PRIME.</h1>
      <p className="testimonials-lead">Google reviews from buyers and sellers across Southwestern Ontario. Read the notes, then ask for a home valuation or a conversation with the team.</p>
      <ReviewsBlock />
      <section className="testimonials-next">
        <h2>Ready for the next step?</h2>
        <p>Ask what your home could be worth, or talk with a PRIME specialist about buying or selling.</p>
        <p>
          <Link className="button" href="/home-valuation/">Home valuation</Link>
          {' '}
          <Link className="button secondary" href="/contact-us/">Talk to PRIME</Link>
        </p>
      </section>
    </main>
  );
}
