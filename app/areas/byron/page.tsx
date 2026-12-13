import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { DeferredListings } from '../../../components/DeferredListings';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';
import { TITLES } from '../../../lib/page-titles.mjs';

const hero = areaHero('byron');

export const metadata = pageMeta(
  TITLES.byron,
  'Homes for sale in Byron, London. Ask the PRIME team to watch the search, or ask what a Byron property could be worth.',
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
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=residential&area=Byron"
      guide="Approved Byron description."
      copyApproved={false}
      specialist={specialistArea('residential')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="byron" heading="Active listings in Byron" statLabel="active listings in Byron." emptyNote="New Byron listings are not in this search right now. Leave your email and the PRIME team will watch Byron with you." />}
      sourcePage="/areas/byron/"
      assetClass="residential"
      area="Byron"
      criteria="Active listings in Byron, London"
      alertHeading="Ask PRIME to watch Byron"
      inquiryHeading="Ask the PRIME team"
      listingsHeading="Active listings in Byron"
      typeLinks={typeLinks}
    />
  );
}
