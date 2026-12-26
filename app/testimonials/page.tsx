import { pageMeta } from '../../components/seo';
import { ReviewsBlock } from '../../components/ReviewsBlock';
import { pageByPath } from '../../lib/seo-catalog.mjs';
import { Wave4Hero } from '../../components/Wave4Hero';
import { PageClose } from '../../components/PageClose';

const page = pageByPath('/testimonials/');

export const metadata = pageMeta(
  page?.title || 'Testimonials | PRIME Real Estate',
  '5.0 from 142 Google reviews. Read PRIME Real Estate Brokerage reviews on Google.',
  '/testimonials/',
  Boolean(page?.copyApproved),
);

export default function TestimonialsPage() {
  return (
    <main className="testimonials-page">
      <Wave4Hero
        image="/images/areas/area-port-stanley.jpg"
        imageAlt="Port Stanley Main Beach photographed by PRIME Media"
        kicker="Client notes"
        title="What clients say after working with PRIME."
        lede="Google reviews from buyers and sellers across Southwestern Ontario. Read the notes, then ask for a home valuation or a conversation with the team."
        primaryHref="/home-valuation/"
        primaryLabel="Home valuation"
        secondaryHref="/contact-us/"
        secondaryLabel="Talk to PRIME"
      />
      <div className="page">
      <ReviewsBlock />
      <PageClose
        title="Ready for the next step?"
        body="Ask what your home could be worth, or talk with a PRIME specialist about buying or selling."
        primaryHref="/home-valuation/"
        primaryLabel="Home valuation"
        secondaryHref="/contact-us/"
        secondaryLabel="Talk to PRIME"
      />
      </div>
    </main>
  );
}
