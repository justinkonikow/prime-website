import { pageMeta } from '../../components/seo';
import { pageByPath } from '../../lib/seo-catalog.mjs';

const page = pageByPath('/testimonials/');

export const metadata = pageMeta(
  page?.title || 'Testimonials | PRIME Real Estate',
  page?.description || 'PRIME has not published client testimonials on this page.',
  '/testimonials/',
  Boolean(page?.copyApproved),
);

export default function TestimonialsPage() {
  return (
    <main className="page narrow">
      <h1>Testimonials</h1>
      <p>PRIME has not published client testimonials on this page.</p>
    </main>
  );
}
