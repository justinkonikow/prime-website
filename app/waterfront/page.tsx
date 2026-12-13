import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { TITLES } from '../../lib/page-titles.mjs';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { pageByPath } from '../../lib/seo-catalog.mjs';

export const metadata = pageMeta(
  TITLES.waterfront,
  'Buy or sell cottages, waterfront retreats, and four-season escapes with a PRIME waterfront specialist from Grand Bend to Bayfield.',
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
        { href: '#area-alert', label: 'Talk with a waterfront specialist' },
        { href: '/home-valuation/?type=waterfront&area=Grand%20Bend%20to%20Bayfield', label: "What's my property worth?", secondary: true },
      ]}
      valueHref="/home-valuation/?type=waterfront&area=Grand%20Bend%20to%20Bayfield"
      path="/waterfront/"
      crumb="Waterfront"
      points={[
        { title: 'Better pricing', body: 'Shoreline, season, and setting are priced for the people buying and the people selling, not treated like an ordinary house.' },
        { title: 'Better marketing', body: 'Retreats and cottages are shown the way a buyer actually experiences them, including the light at the end of the day.' },
        { title: 'Dedicated specialists', body: 'Recreational property stays with people who know the lakes and the communities along them.' },
      ]}
    >
      <p><Link href="/areas/lake-huron-waterfront/">Grand Bend to Bayfield</Link></p>
      <SpecialistInquiry sourcePage="/waterfront/" assetClass="waterfront" heading="Talk with a waterfront specialist" showAgreement />
      <h2>Waterfront communities</h2>
      <ul className="platform-links">
        {related.map((href: string) => (
          <li key={href}><Link href={href}>{href.split('/').filter(Boolean).join(' / ').replace(/-/g, ' ')}</Link></li>
        ))}
      </ul>
    </PlatformLanding>
  );
}
