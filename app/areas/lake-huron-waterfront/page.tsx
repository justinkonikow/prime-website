import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { activeAreaSnapshot } from '../../../lib/area-stats.mjs';
import { resolveSpecialist } from '../../../lib/specialist-routing.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Lake Huron waterfront | PRIME Real Estate',
  'Grand Bend to Bayfield, across Lambton and Huron. Active residential counts only, with a waterfront alert.',
  '/areas/lake-huron-waterfront',
  false,
);

export default async function LakeHuronPage() {
  const snapshot = await activeAreaSnapshot([{ city: 'Grand Bend' }, { city: 'Bayfield' }], { env: process.env });
  const specialist = resolveSpecialist('waterfront', 'Grand Bend');
  return (
    <AreaPilot
      image="/images/homepage/asset-recreational.jpg"
      imageAlt="Waterfront property at dusk photographed by PRIME Media"
      eyebrow="Locally owned · Global reach"
      title="Lake Huron waterfront: Grand Bend to Bayfield."
      lede="One page for the Lambton and Huron shore between Grand Bend and Bayfield. The public feed here is active residential listings in those municipalities, not a waterfront-only extract."
      hook="One alert covers Grand Bend through Bayfield. A waterfront owner is still to be named."
      guide="Replace this note with PRIME's approved shore description for Grand Bend, Bayfield, and the communities between them. No market statistics were written here."
      specialist={specialist}
      stats={snapshot.available ? {
        available: true,
        count: snapshot.count,
        capped: snapshot.capped,
        label: 'displayable active residential listings in Grand Bend and Bayfield combined. This is not a waterfront-only count.',
      } : null}
      listings={snapshot.listings}
      sourcePage="/areas/lake-huron-waterfront/"
      assetClass="waterfront"
      area="Grand Bend to Bayfield"
      criteria="Active residential listings in Grand Bend and Bayfield. Waterfront interest."
    />
  );
}
