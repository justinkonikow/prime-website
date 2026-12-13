import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { DeferredListings } from '../../../components/DeferredListings';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';
import { TITLES } from '../../../lib/page-titles.mjs';

const hero = areaHero('huron-farms');
const copy = `South Huron sits at the southern edge of Huron County, one of Ontario's leading farm counties. The municipality was formed in 2001 from the Town of Exeter and the townships of Stephen and Usborne, and its farmland surrounds communities like Crediton, Centralia, Dashwood, Kirkton and Huron Park.

Exeter is the hub. The "Home of the White Squirrel" sits on the Ausable River, with a Main Street of shops and services and South Huron Hospital, part of the Huron Health System. It's an easy drive to London and to the lake at Grand Bend.

Huron County's farms are led by grains and oilseeds, hogs, and poultry and eggs, and South Huron's operations reflect that mix, from cash-crop land to livestock barns. Soils and drainage vary farm to farm, so ask for the tile drainage map, the soil types and the condition of every building before you decide.

PRIME's agricultural team includes people who farm. Whether you're expanding, starting out or selling the home farm, they'll help you look at the land, the buildings and the plan together.`;

export const metadata = pageMeta(
  TITLES.southHuronFarms,
  'Farms and farmland for sale around Exeter and South Huron, Huron County. Cash-crop and livestock farms. Talk to PRIME\'s agricultural team today.',
  '/areas/south-huron-farms',
);

const typeLinks = [
  { href: '/areas/huron-county-farms/', label: 'Huron County farms' },
  { href: '/exeter/', label: 'Exeter' },
  { href: '/farms/', label: 'Farms and land' },
  { href: '/areas/grand-bend-homes/', label: 'Grand Bend homes and cottages' },
];

export default function SouthHuronFarmsPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="The PRIME platform"
      title="Farms for sale around Exeter and South Huron."
      lede="Farm and agricultural land in South Huron, including Exeter, Stephen and Usborne."
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=farm&area=South%20Huron"
      guide={copy}
      copyApproved
      specialist={specialistArea('farms_land')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="south-huron-farms" heading="Active South Huron farm listings" statLabel="active farm and land listings in South Huron." emptyNote="New South Huron farm listings are not in this search right now. Leave your email and a PRIME farm and land specialist will watch the area with you." />}
      sourcePage="/areas/south-huron-farms/"
      assetClass="farms_land"
      area="South Huron"
      criteria="Exeter and South Huron farms and agricultural land"
      alertHeading="Ask PRIME to watch South Huron farms"
      inquiryHeading="Ask a PRIME farm and land specialist"
      listingsHeading="Active South Huron farm listings"
      typeLinks={typeLinks}
    />
  );
}
