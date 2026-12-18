import { pageMeta } from '../../components/seo';
import { ReviewsBlock } from '../../components/ReviewsBlock';
import { pageByPath } from '../../lib/seo-catalog.mjs';

const page = pageByPath('/testimonials/');

export const metadata = pageMeta(
  page?.title || 'Testimonials | PRIME Real Estate',
  '5.0 from 140+ Google reviews. Read PRIME Real Estate Brokerage reviews on Google.',
  '/testimonials/',
  Boolean(page?.copyApproved),
);

export default function TestimonialsPage() {
  return (
    <main className="page narrow">
      <h1>Testimonials</h1>
      <ReviewsBlock />
    </main>
  );
}
