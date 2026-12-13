import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { activeAreaSnapshot } from '../../../lib/area-stats.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Byron, London | PRIME Real Estate',
  'Byron, London. Active listings, and an alert with the PRIME team.',
  '/areas/byron',
  false,
);

export default async function ByronPage() {
  const snapshot = await activeAreaSnapshot([{ q: 'Byron' }], { env: process.env });
  const specialist = specialistArea('residential');
  const count = snapshot.count ?? 0;
  const hasListings = snapshot.available && count > 0;
  return (
    <AreaPilot
      image="/images/homepage/asset-residential.jpg"
      imageAlt="Neighbourhood home exterior photographed by PRIME Media"
      eyebrow="Locally owned · Global reach"
      title="Byron, London."
      lede="A London neighbourhood for people buying or selling in Byron. See what is active, or have the PRIME team watch it with you."
      hook="Start with Byron. Widen the search only if you mean to."
      cta={{ href: '#area-alert', label: 'Get new Byron listings first' }}
      guide="Replace this note with PRIME's approved Byron description."
      specialist={specialist}
      stats={hasListings ? {
        available: true,
        count,
        capped: snapshot.capped,
        label: 'active listings in Byron.',
      } : null}
      listings={hasListings ? snapshot.listings : []}
      sourcePage="/areas/byron/"
      assetClass="residential"
      area="Byron"
      criteria="Active listings in Byron, London."
      alertHeading="Get new Byron listings first"
      inquiryHeading="Ask the PRIME team"
      listingsHeading="Active listings in Byron"
    />
  );
}
