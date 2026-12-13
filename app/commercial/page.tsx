import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { pageByPath } from '../../lib/seo-catalog.mjs';

export const metadata = pageMeta(
  'Commercial & Investments | PRIME Real Estate',
  'Buy, sell, or invest in retail, industrial, multi-family, and income-producing property with PRIME in Southwestern Ontario.',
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
        { href: '/contact/', label: 'Talk with a commercial specialist' },
        { href: '/commercial/sell/', label: 'Selling a commercial property', secondary: true },
      ]}
      points={[
        { title: 'Better pricing', body: 'Income, use, and location are priced in the open, for owners selling and for people buying or investing.' },
        { title: 'Better marketing', body: 'The property is presented to the right buyers, tenants, and investors, not buried in a generic listing.' },
        { title: 'Dedicated specialists', body: 'Commercial work stays with people who know retail, industrial, multi-family, and income property.' },
      ]}
    >
      <SpecialistInquiry sourcePage="/commercial/" assetClass="commercial" heading="Talk with a commercial specialist" />
      <h2>Where to go next</h2>
      <ul className="platform-links">
        {related.map((href: string) => (
          <li key={href}><Link href={href}>{href.split('/').filter(Boolean).join(' / ').replace(/-/g, ' ')}</Link></li>
        ))}
      </ul>
    </PlatformLanding>
  );
}
