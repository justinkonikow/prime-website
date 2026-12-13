import { Suspense } from 'react';
import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { ActiveClassList } from '../../../components/ActiveClassList';
import { activeAreaSnapshot } from '../../../lib/area-stats.mjs';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';

export const dynamic = 'force-dynamic';

const hero = areaHero('lake-huron');
const SHORE_CITIES = ['Lambton Shores', 'Bluewater'];

export const metadata = pageMeta(
  'Lake Huron Waterfront | PRIME Real Estate',
  'Waterfront and homes from Grand Bend in Lambton Shores to Bayfield in Bluewater. Get new shoreline listings first, or ask the PRIME team.',
  '/areas/lake-huron-waterfront',
  false,
);

const typeLinks = [
  { href: '/grand-bend/', label: 'Grand Bend' },
  { href: '/grand-bend/residential/', label: 'Grand Bend homes' },
  { href: '/grand-bend/waterfront/', label: 'Grand Bend waterfront' },
  { href: '/bayfield/', label: 'Bayfield' },
  { href: '/bayfield/residential/', label: 'Bayfield homes' },
  { href: '/bayfield/waterfront/', label: 'Bayfield waterfront' },
  { href: '/lambton-shores/', label: 'Lambton Shores' },
];

export default function LakeHuronPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="Locally owned · Global reach"
      title="Lake Huron waterfront: Grand Bend to Bayfield."
      lede="Grand Bend is in Lambton Shores. Bayfield is in Bluewater. One page for the Lambton and Huron shore."
      hook="Homes for sale along the shore, with one alert that covers both municipalities."
      cta={{ href: '#area-alert', label: 'Get new shoreline listings first' }}
      worthHref="/home-valuation/?type=waterfront&area=Grand%20Bend%20to%20Bayfield"
      guide="Approved shore description for Grand Bend, Bayfield, and the communities between them."
      copyApproved={false}
      specialist={specialistArea('waterfront')}
      stats={null}
      listings={[]}
      listingsSlot={<Suspense fallback={null}><ShoreListings /></Suspense>}
      sourcePage="/areas/lake-huron-waterfront/"
      assetClass="waterfront"
      area="Grand Bend to Bayfield"
      criteria="Active listings in Lambton Shores and Bluewater, from Grand Bend to Bayfield."
      alertHeading="Get new shoreline listings first"
      inquiryHeading="Ask a PRIME waterfront specialist"
      listingsHeading="Active shoreline listings"
      typeLinks={typeLinks}
    />
  );
}

async function ShoreListings() {
  const snapshot = await activeAreaSnapshot(SHORE_CITIES.map(city => ({ city })), { env: process.env });
  const count = snapshot.count ?? 0;
  if (!snapshot.available || count < 1) {
    return <p className="pilot-empty">New shoreline listings are not in this search right now. Leave your email and the PRIME team will watch Grand Bend and Bayfield with you.</p>;
  }
  return (
    <>
      {!snapshot.capped ? <p className="pilot-stat"><strong>{count.toLocaleString('en-CA')}</strong> active listings in Lambton Shores and Bluewater.</p> : <p className="pilot-note">A selection of current shoreline listings.</p>}
      <ActiveClassList listings={snapshot.listings} heading="Active shoreline listings" selection={Boolean(snapshot.capped)} />
    </>
  );
}
