import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { activeAreaSnapshot } from '../../../lib/area-stats.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Lake Huron waterfront | PRIME Real Estate',
  'From Grand Bend to Bayfield. Active listings on the Lambton and Huron shore, and an alert when new ones arrive.',
  '/areas/lake-huron-waterfront',
  false,
);

export default async function LakeHuronPage() {
  const snapshot = await activeAreaSnapshot([{ city: 'Grand Bend' }, { city: 'Bayfield' }], { env: process.env });
  const specialist = specialistArea('waterfront');
  const count = snapshot.count ?? 0;
  const hasListings = snapshot.available && count > 0;
  return (
    <AreaPilot
      image="/images/homepage/asset-recreational.jpg"
      imageAlt="Waterfront property at dusk photographed by PRIME Media"
      eyebrow="Locally owned · Global reach"
      title="Lake Huron waterfront: Grand Bend to Bayfield."
      lede="From Grand Bend to Bayfield, one page for the Lambton and Huron shore."
      hook="Homes for sale in both towns, with one alert that covers the shore."
      cta={{ href: '#area-alert', label: 'Get new shoreline listings first' }}
      guide="Replace this note with PRIME's approved shore description for Grand Bend, Bayfield, and the communities between them."
      specialist={specialist}
      stats={hasListings ? {
        available: true,
        count,
        capped: snapshot.capped,
        label: 'active listings in Grand Bend and Bayfield.',
      } : null}
      listings={hasListings ? snapshot.listings : []}
      sourcePage="/areas/lake-huron-waterfront/"
      assetClass="waterfront"
      area="Grand Bend to Bayfield"
      criteria="Active listings in Grand Bend and Bayfield."
      alertHeading="Get new shoreline listings first"
      inquiryHeading="Ask a PRIME waterfront specialist"
      listingsHeading="Active listings"
    />
  );
}
