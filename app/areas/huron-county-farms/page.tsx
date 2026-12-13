import { Suspense } from 'react';
import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { ActiveClassList } from '../../../components/ActiveClassList';
import { activeClassSnapshot, HURON_FARM_CITIES } from '../../../lib/area-stats.mjs';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';

export const dynamic = 'force-dynamic';

const hero = areaHero('huron-farms');

export const metadata = pageMeta(
  'Huron County Farms | PRIME Real Estate',
  'Farms, acreage, and rural land in Huron County. Get new listings first, or ask a PRIME farm and land specialist what a property could be worth.',
  '/areas/huron-county-farms',
  false,
);

const typeLinks = [
  { href: '/huron-county/', label: 'Huron County' },
  { href: '/huron-county/residential/', label: 'Huron County homes' },
  { href: '/huron-county/waterfront/', label: 'Huron County waterfront' },
  { href: '/huron-county/vacant-land/', label: 'Huron County vacant land' },
  { href: '/huron-county/commercial/', label: 'Huron County commercial' },
  { href: '/farms/', label: 'Farms and land' },
  { href: '/areas/byron/', label: 'Byron, London' },
  { href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' },
];

export default function HuronFarmsPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="The PRIME platform"
      title="Huron County farms."
      lede="Acreage, working farms, and rural land across Huron County, with a PRIME farm and land specialist when you are ready to talk."
      cta={{ href: '#area-alert', label: 'Get new Huron County farms first' }}
      worthHref="/home-valuation/?type=farms_land&area=Huron%20County"
      guide="Approved Huron County farm description."
      copyApproved={false}
      specialist={specialistArea('farms_land')}
      stats={null}
      listings={[]}
      listingsSlot={<Suspense fallback={null}><HuronListings /></Suspense>}
      sourcePage="/areas/huron-county-farms/"
      assetClass="farms_land"
      area="Huron County"
      criteria="Huron County farms, acreage, and rural land."
      alertHeading="Get new Huron County farms first"
      inquiryHeading="Ask a PRIME farm and land specialist"
      listingsHeading="Active farm and land listings"
      typeLinks={typeLinks}
    />
  );
}

async function HuronListings() {
  const snapshot = await activeClassSnapshot('farm', { cities: HURON_FARM_CITIES }, { env: process.env });
  if (!snapshot.available || snapshot.count < 1) {
    return <p className="pilot-empty">New Huron County farm and land listings are not in this search right now. Leave your email and a PRIME farm and land specialist will watch the county with you.</p>;
  }
  return (
    <>
      {!snapshot.capped ? <p className="pilot-stat"><strong>{snapshot.count.toLocaleString('en-CA')}</strong> active farm and land listings in Huron County.</p> : <p className="pilot-note">A selection of current listings.</p>}
      <ActiveClassList listings={snapshot.listings} heading="Active farm and land listings" selection={snapshot.capped} />
    </>
  );
}
