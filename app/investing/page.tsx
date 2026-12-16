import { pageMeta } from '../../components/seo';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { quotesFor } from '../../lib/review-quotes.mjs';

export const metadata = pageMeta(
  'Commercial and Income Property | PRIME Real Estate',
  'Ask PRIME about commercial property and income property in London and Southwestern Ontario. A specialist follows up.',
  '/investing',
);

export default function InvestingPage() {
  return (
    <PlatformLanding
      image="/images/homepage/asset-commercial.jpg"
      imageAlt="Commercial property photographed by PRIME Media"
      eyebrow="Investing"
      title="Commercial and income property."
      lede="Tell PRIME what the property needs to do: a purchase, a lease, or an income property in London or Southwestern Ontario."
      actions={[{ href: '#area-alert', label: 'Talk with a commercial specialist' }]}
      points={[]}
      path="/investing/"
      crumb="Investing"
      reviewSlot={quotesFor('commercial').length ? 'commercial' : ''}
    >
      <SpecialistInquiry sourcePage="/investing/" assetClass="commercial" heading="Ask about commercial and income property" showAgreement />
    </PlatformLanding>
  );
}
