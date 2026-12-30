import { activeClassSnapshot } from '../lib/area-stats.mjs';
import { AssetHubBand } from './AssetHubBand';

export async function AssetClassBoard({
  kind,
  whyTitle,
  why,
  listingHeading,
  listingId,
  specialistBenefit,
}: {
  kind: 'farm' | 'commercial';
  whyTitle: string;
  why: { title: string; body: string }[];
  listingHeading: string;
  listingId?: string;
  specialistBenefit: string;
}) {
  const snapshot = await activeClassSnapshot(kind, {}, { env: process.env });
  return (
    <AssetHubBand
      whyTitle={whyTitle}
      why={why}
      specialistHref="/agents/justin-konikow/"
      specialistName="Justin Konikow and Shannon Grogan"
      specialistRole="Co-founders, PRIME Real Estate"
      specialistPhoto="/shared/assets/agents/jk.png"
      specialistBenefit={specialistBenefit}
      listings={snapshot.listings}
      listingHeading={listingHeading}
      listingId={listingId}
    />
  );
}
