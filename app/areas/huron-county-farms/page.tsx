import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { DeferredListings } from '../../../components/DeferredListings';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';
import { TITLES } from '../../../lib/page-titles.mjs';

const hero = areaHero('huron-farms');
const copy = `Huron County is one of Ontario's great farming counties. According to the Ontario Federation of Agriculture's 2024 county snapshot, it has about 2,560 farms on roughly 681,000 acres of farmland, led by grains and oilseeds, hogs, and poultry and eggs. Hensall, in Bluewater, calls itself the White Bean Capital of Canada and is home to Hensall Co-op, a global name in edible beans.

No two Huron farms are the same, starting with the ground. Soils range from heavier clay loams, such as Brookston clay loam, which drains slowly and usually relies on tile drainage, to lighter sandy loams. That's why the tile drainage map, the soil types and the condition of the buildings matter as much as the acreage.

Whether you're adding acres to a cash-crop operation, buying a livestock farm, or looking for a hobby farm with a shop, start with how you plan to farm it. PRIME's agricultural team includes people who farm, and they'll help you ask the right questions about the land, the buildings, the access and your plans.`;

export const metadata = pageMeta(
  TITLES.huronFarms,
  "Huron County farms and farmland for sale, from cash-crop acres to livestock and hobby farms. Talk to PRIME's agricultural team, which includes farmers.",
  '/areas/huron-county-farms',
  false,
);

const typeLinks = [
  { href: '/huron-county/', label: 'Huron County' },
  { href: '/areas/south-huron-farms/', label: 'Exeter and South Huron farms' },
  { href: '/farms/', label: 'Farms and land' },
  { href: '/areas/byron/', label: 'Byron' },
  { href: '/areas/lake-huron-waterfront/', label: 'Lake Huron shore' },
  { href: '/areas/goderich-waterfront/', label: 'Goderich waterfront' },
];

export default function HuronFarmsPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="The PRIME platform"
      title="Huron County farms, sold by people who understand farming."
      lede="Farm and land listings across Huron County's nine municipalities."
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=farm&area=Huron%20County"
      guide={copy}
      copyApproved
      specialist={specialistArea('farms_land')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="huron-farms" heading="Active farm and land listings" statLabel="active farm and land listings in Huron County." emptyNote="New Huron County farm and land listings are not in this search right now. Leave your email and a PRIME farm and land specialist will watch the county with you." />}
      sourcePage="/areas/huron-county-farms/"
      assetClass="farms_land"
      area="Huron County"
      criteria="Huron County farms and agricultural land"
      alertHeading="Ask PRIME to watch Huron County farms"
      inquiryHeading="Ask a PRIME farm and land specialist"
      listingsHeading="Active farm and land listings"
      typeLinks={typeLinks}
    />
  );
}
