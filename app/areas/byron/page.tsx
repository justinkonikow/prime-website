import { Suspense } from 'react';
import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { ActiveClassList } from '../../../components/ActiveClassList';
import { activeAreaSnapshot } from '../../../lib/area-stats.mjs';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';

export const dynamic = 'force-dynamic';

const hero = areaHero('byron');

export const metadata = pageMeta(
  'Byron, London | PRIME Real Estate',
  'Homes for sale in Byron, London. Get new listings first, or ask the PRIME team what a Byron property could be worth.',
  '/areas/byron',
  false,
);

const typeLinks = [
  { href: '/london/', label: 'London' },
  { href: '/london/residential/', label: 'London homes' },
  { href: '/london/vacant-land/', label: 'London vacant land' },
  { href: '/london/commercial/', label: 'London commercial' },
  { href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' },
  { href: '/areas/huron-county-farms/', label: 'Huron County farms' },
];

export default function ByronPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="Locally owned · Global reach"
      title="Byron, London."
      lede="A London neighbourhood for people buying or selling in Byron. See what is active, or have the PRIME team watch it with you."
      hook="Start with Byron. Widen the search only if you mean to."
      cta={{ href: '#area-alert', label: 'Get new Byron listings first' }}
      worthHref="/home-valuation/?type=residential&area=Byron"
      guide="Approved Byron description."
      copyApproved={false}
      specialist={specialistArea('residential')}
      stats={null}
      listings={[]}
      listingsSlot={<Suspense fallback={null}><ByronListings /></Suspense>}
      sourcePage="/areas/byron/"
      assetClass="residential"
      area="Byron"
      criteria="Active listings in Byron, London."
      alertHeading="Get new Byron listings first"
      inquiryHeading="Ask the PRIME team"
      listingsHeading="Active listings in Byron"
      typeLinks={typeLinks}
    />
  );
}

async function ByronListings() {
  const snapshot = await activeAreaSnapshot([{ q: 'Byron' }], { env: process.env });
  const count = snapshot.count ?? 0;
  if (!snapshot.available || count < 1) {
    return <p className="pilot-empty">New Byron listings are not in this search right now. Leave your email and the PRIME team will watch Byron with you.</p>;
  }
  return (
    <>
      {!snapshot.capped ? <p className="pilot-stat"><strong>{count.toLocaleString('en-CA')}</strong> active listings in Byron.</p> : null}
      <ActiveClassList listings={snapshot.listings} heading="Active listings in Byron" selection={Boolean(snapshot.capped)} />
    </>
  );
}
