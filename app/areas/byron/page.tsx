import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { activeAreaSnapshot } from '../../../lib/area-stats.mjs';
import { resolveSpecialist } from '../../../lib/specialist-routing.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Byron, London | PRIME Real Estate',
  'Active residential listings and a Byron alert with a PRIME specialist. This is not full MLS® access.',
  '/areas/byron',
  false,
);

export default async function ByronPage() {
  const snapshot = await activeAreaSnapshot([{ q: 'Byron' }], { env: process.env });
  const specialist = resolveSpecialist('residential', 'Byron');
  return (
    <AreaPilot
      image="/images/homepage/asset-residential.jpg"
      imageAlt="Neighbourhood home exterior photographed by PRIME Media"
      eyebrow="Locally owned · Global reach"
      title="Byron, London."
      lede="A London neighbourhood page for people buying or selling in Byron, with active residential listings and a specialist from the PRIME routing table."
      hook="The useful next step is a Byron alert, not a citywide London search."
      guide="Replace this note with PRIME's approved Byron description. No market statistics were written here."
      specialist={specialist}
      stats={snapshot.available ? {
        available: true,
        count: snapshot.count,
        capped: snapshot.capped,
        label: 'displayable active residential listings whose public address or city text matches Byron. This is not every London listing.',
      } : null}
      listings={snapshot.listings}
      sourcePage="/areas/byron/"
      assetClass="residential"
      area="Byron"
      criteria="Active residential listings matching Byron."
    />
  );
}
