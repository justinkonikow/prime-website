import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { DeferredListings } from '../../../components/DeferredListings';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';
import { TITLES } from '../../../lib/page-titles.mjs';

const hero = areaHero('huron-farms');

export const metadata = pageMeta(
  TITLES.huronFarms,
  'Farms, acreage, and rural land in Huron County. Ask the PRIME team to watch the search, or ask what a property could be worth.',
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
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=farm&area=Huron%20County"
      guide="Approved Huron County farm description."
      copyApproved={false}
      specialist={specialistArea('farms_land')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="huron-farms" heading="Active farm and land listings" statLabel="active farm and land listings in Huron County." emptyNote="New Huron County farm and land listings are not in this search right now. Leave your email and a PRIME farm and land specialist will watch the county with you." />}
      sourcePage="/areas/huron-county-farms/"
      assetClass="farms_land"
      area="Huron County"
      criteria="Huron County farms, acreage, and rural land"
      alertHeading="Ask PRIME to watch Huron County farms"
      inquiryHeading="Ask a PRIME farm and land specialist"
      listingsHeading="Active farm and land listings"
      typeLinks={typeLinks}
    />
  );
}
