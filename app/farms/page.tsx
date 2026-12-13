import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { ActiveClassList } from '../../components/ActiveClassList';
import { activeClassSnapshot } from '../../lib/area-stats.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Farms & Land | PRIME Real Estate',
  'Buy or sell agricultural acreage, rural estates, and working farmland with PRIME specialists across Southwestern Ontario.',
  '/farms',
);

export default async function FarmsPage() {
  const snapshot = await activeClassSnapshot('farm', {}, { env: process.env });
  return (
    <PlatformLanding
      image="/images/homepage/asset-farms.jpg"
      imageAlt="Aerial view of rural acreage photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Farms and land, with specialists who know the ground."
      lede="More than an agent or a traditional brokerage. PRIME is locally owned, with global reach, for people buying or selling agricultural acreage, rural estates, and working farmland."
      actions={[
        { href: '/contact/', label: 'Talk with a farm and land specialist' },
        { href: '/home-valuation/', label: 'Request a valuation', secondary: true },
      ]}
      points={[
        { title: 'Better pricing', body: 'Pricing starts from the land, the operation, and the local market, not a generic city average.' },
        { title: 'Better marketing', body: 'Acreage, rural estates, and working farms are presented with photography and a story buyers can actually use.' },
        { title: 'Dedicated specialists', body: 'You work with people who handle farms and land, whether you are buying the next property or selling one.' },
      ]}
    >
      <p className="asset-lead">Tell us the township, the acreage, and whether you are buying or selling. A PRIME farm and land specialist follows up. An inquiry does not create a representation agreement.</p>
      <p><Link href="/areas/huron-county-farms/">Huron County farms</Link></p>
      {snapshot.count > 0 && !snapshot.capped ? <p className="pilot-stat"><strong>{snapshot.count.toLocaleString('en-CA')}</strong> active farm and land listings.</p> : null}
      <ActiveClassList listings={snapshot.listings} heading="Active farm and land listings" selection={snapshot.count > 0 && snapshot.capped} />
      <SpecialistInquiry sourcePage="/farms/" assetClass="farms_land" heading="Talk with a farm and land specialist" />
    </PlatformLanding>
  );
}
