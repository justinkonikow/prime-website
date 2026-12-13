import { Suspense } from 'react';
import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { TITLES } from '../../lib/page-titles.mjs';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { ActiveClassList } from '../../components/ActiveClassList';
import { LegalFinePrint } from '../../components/LegalFinePrint';
import { pageByPath } from '../../lib/seo-catalog.mjs';
import { activeClassSnapshot } from '../../lib/area-stats.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  TITLES.commercial,
  'Buy, sell, or invest in retail, industrial, multi-family, and income-producing property with a PRIME commercial specialist in Southwestern Ontario.',
  '/commercial',
);

export default function CommercialPage() {
  const related = pageByPath('/commercial/')?.related || [];
  return (
    <PlatformLanding
      image="/images/homepage/asset-commercial.jpg"
      imageAlt="Commercial property photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Commercial property and investments, handled properly."
      lede="More than an agent or a traditional brokerage. Buy, sell, or invest in retail, industrial, multi-family, and income-producing assets with local specialists and global reach."
      actions={[
        { href: '#area-alert', label: 'Talk with a commercial specialist' },
        { href: '/home-valuation/?type=commercial&area=Southwestern%20Ontario', label: "What's my property worth?", secondary: true },
      ]}
      valueHref="/home-valuation/?type=commercial&area=Southwestern%20Ontario"
      notices={false}
      path="/commercial/"
      crumb="Commercial"
      points={[
        { title: 'Better pricing', body: 'Income, use, and location are priced in the open, for owners selling and for people buying or investing.' },
        { title: 'Better marketing', body: 'The property is presented to the right buyers, tenants, and investors, not buried in a generic listing.' },
        { title: 'Dedicated specialists', body: 'Commercial work stays with people who know retail, industrial, multi-family, and income property.' },
      ]}
    >
      <div className="listing-stack">
        <div className="specialist-block">
          <SpecialistInquiry sourcePage="/commercial/" assetClass="commercial" heading="Talk with a commercial specialist" showAgreement />
        </div>
        <div className="listings-block">
          <Suspense fallback={null}><CommercialListings /></Suspense>
          <h2>Where to go next</h2>
          <ul className="platform-links">
            {related.map((href: string) => (
              <li key={href}><Link href={href}>{href.split('/').filter(Boolean).join(' / ').replace(/-/g, ' ')}</Link></li>
            ))}
          </ul>
          <LegalFinePrint />
        </div>
      </div>
    </PlatformLanding>
  );
}

async function CommercialListings() {
  const snapshot = await activeClassSnapshot('commercial', {}, { env: process.env });
  return (
    <>
      {snapshot.count > 0 && !snapshot.capped ? <p className="pilot-stat"><strong>{snapshot.count.toLocaleString('en-CA')}</strong> active commercial listings.</p> : null}
      <ActiveClassList listings={snapshot.listings} heading="Active commercial listings" selection={snapshot.count > 0 && snapshot.capped} />
    </>
  );
}
