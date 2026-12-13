import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { pageByPath } from '../../lib/seo-catalog.mjs';

export const metadata = pageMeta(
  'Waterfront & Recreational | PRIME Real Estate',
  'Buy or sell cottages, waterfront retreats, and four-season escapes with PRIME specialists across Southwestern Ontario.',
  '/waterfront',
);

export default function WaterfrontPage() {
  const related = pageByPath('/waterfront/')?.related || [];
  return (
    <PlatformLanding
      image="/images/homepage/asset-recreational.jpg"
      imageAlt="Waterfront property at dusk photographed by PRIME Media"
      eyebrow="Locally owned · Global reach"
      title="Waterfront and recreational property, with people who know the shore."
      lede="More than an agent or a traditional brokerage. Buy or sell cottages, waterfront retreats, and four-season escapes with specialists who live in this market."
      actions={[
        { href: '/contact/', label: 'Talk with a waterfront specialist' },
        { href: '/areas/lake-huron-waterfront/', label: 'Grand Bend to Bayfield', secondary: true },
      ]}
      points={[
        { title: 'Better pricing', body: 'Shoreline, season, and setting are priced for the people buying and the people selling, not treated like an ordinary house.' },
        { title: 'Better marketing', body: 'Retreats and cottages are shown the way a buyer actually experiences them, including the light at the end of the day.' },
        { title: 'Dedicated specialists', body: 'Recreational property stays with people who know the lakes and the communities along them.' },
      ]}
    >
      <SpecialistInquiry sourcePage="/waterfront/" assetClass="waterfront" heading="Talk with a waterfront specialist" />
      <h2>Waterfront communities</h2>
      <ul className="platform-links">
        {related.map((href: string) => (
          <li key={href}><Link href={href}>{href.split('/').filter(Boolean).join(' / ').replace(/-/g, ' ')}</Link></li>
        ))}
      </ul>
    </PlatformLanding>
  );
}
