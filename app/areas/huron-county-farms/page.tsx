import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { resolveSpecialist } from '../../../lib/specialist-routing.mjs';

export const metadata = pageMeta(
  'Huron County farms | PRIME Real Estate',
  'Huron County farms and land with Ryan McLean. Farm counts are not taken from the residential feed.',
  '/areas/huron-county-farms',
  false,
);

export default function HuronFarmsPage() {
  const specialist = resolveSpecialist('farms_land', 'Huron County');
  return (
    <AreaPilot
      image="/images/homepage/asset-farms.jpg"
      imageAlt="Aerial view of rural acreage photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Huron County farms."
      lede="Agricultural acreage and working land in Huron County. Farm listings are not published on the public residential feed, so this page does not borrow a residential count."
      hook="Tell Ryan the township and the acreage. The residential search is not used as a stand-in."
      guide="Replace this note with PRIME's approved Huron County farm description. No acreage totals or sale prices were written here."
      specialist={specialist}
      stats={null}
      listings={[]}
      sourcePage="/areas/huron-county-farms/"
      assetClass="farms_land"
      area="Huron County"
      criteria="Huron County farms and land."
    />
  );
}
