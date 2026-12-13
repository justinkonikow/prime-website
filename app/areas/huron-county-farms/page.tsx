import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { activeClassSnapshot, HURON_FARM_CITIES } from '../../../lib/area-stats.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Huron County farms | PRIME Real Estate',
  'Acreage, working farms, and rural land in Huron County. Ask a PRIME farm and land specialist, or get new listings first.',
  '/areas/huron-county-farms',
  false,
);

export default async function HuronFarmsPage() {
  const snapshot = await activeClassSnapshot('farm', { cities: HURON_FARM_CITIES }, { env: process.env });
  const specialist = specialistArea('farms_land');
  const hasListings = snapshot.count > 0;
  return (
    <AreaPilot
      image="/images/homepage/asset-farms.jpg"
      imageAlt="Aerial view of rural acreage photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Huron County farms."
      lede="Acreage, working farms, and rural land across Huron County, with a PRIME farm and land specialist when you are ready to talk."
      cta={{ href: '#area-alert', label: 'Get new Huron County farms first' }}
      guide="Replace this note with PRIME's approved Huron County farm description."
      specialist={specialist}
      stats={hasListings ? {
        available: true,
        count: snapshot.count,
        capped: snapshot.capped,
        label: 'active farm and land listings in Huron County.',
      } : null}
      listings={hasListings ? snapshot.listings : []}
      selection={Boolean(hasListings && snapshot.capped)}
      sourcePage="/areas/huron-county-farms/"
      assetClass="farms_land"
      area="Huron County"
      criteria="Huron County farms, acreage, and rural land."
      alertHeading="Get new Huron County farms first"
      inquiryHeading="Ask a PRIME farm and land specialist"
      listingsHeading="Active farm and land listings"
    />
  );
}
