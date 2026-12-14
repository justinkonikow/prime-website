import { pageMeta } from '../seo';
import { AreaPilot } from '../AreaPilot';
import { DeferredListings } from '../DeferredListings';
import { areaHero } from '../../lib/area-heroes.mjs';
import { specialistArea } from '../../lib/specialist-routing.mjs';
import { TITLES } from '../../lib/page-titles.mjs';

const hero = areaHero('goderich', 'waterfront');
const copy = `Goderich is Huron County's county seat and its largest town, set on the bluffs where the Maitland River meets Lake Huron. Locals proudly call it "Canada's prettiest town," and the town's layout makes the case: an octagonal downtown called The Square, with the county courthouse at its centre and heritage storefronts all around.

The waterfront is a working harbour as well as a playground. Salt mining here dates back to 1866, and the harbour is home to the Goderich salt mine, which Compass Minerals describes as the world's largest underground salt mine. Nearby, the town's beaches, boardwalk and lookouts face west for some of the best sunsets on the lake.

North and south of town, the shoreline continues through Ashfield-Colborne-Wawanosh and Central Huron, with cottages and year-round homes along the bluffs. Many lakefront lots sit high above the water, so ask about bluff stability, stair access to the beach, setbacks and services before you buy.

Selling on the water? A PRIME specialist can show you what your property is worth and how our media team would present it.`;

export const metadata = pageMeta(
  TITLES.goderich,
  'Goderich waterfront, lake-view homes and cottages for sale on Lake Huron, plus Central Huron and Ashfield-Colborne-Wawanosh. Matches from PRIME.',
  '/goderich/waterfront/',
);

const typeLinks = [
  { href: '/waterfront/', label: 'Waterfront homes' },
];

const faqs = [
  { q: 'Where is Goderich?', a: 'Goderich is Huron County’s county seat, on the bluffs where the Maitland River meets Lake Huron.' },
  { q: 'What is the downtown like?', a: 'The town is laid out around an octagonal square, with the county courthouse at the centre.' },
  { q: 'What is the waterfront?', a: 'A working harbour, beaches, a boardwalk and lookouts that face west over the lake.' },
  { q: 'What should I check on a bluff lot?', a: 'Ask about bluff stability, stair access to the beach, setbacks and whether the property is on municipal services or a well and septic.' },
];

export default function GoderichWaterfrontPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="Full-service brokerage"
      title="Goderich Waterfront Homes for Sale"
      lede="Residential listings in Goderich, Central Huron, and Ashfield-Colborne-Wawanosh."
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=waterfront&area=Goderich"
      guide={copy}
      copyApproved
      specialist={specialistArea('waterfront')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="goderich" heading="Active shoreline listings" statLabel="active listings in Goderich, Central Huron, and Ashfield-Colborne-Wawanosh." emptyNote="New listings in this stretch are not in the search right now. Leave your email and the PRIME team will watch it with you." />}
      sourcePage="/goderich/waterfront/"
      countArea="goderich"
      faqs={faqs}
      assetClass="waterfront"
      area="Goderich"
      criteria="Goderich, Central Huron, and Ashfield-Colborne-Wawanosh residential listings"
      alertHeading="Ask PRIME to watch Goderich waterfront"
      inquiryHeading="Ask the PRIME team"
      listingsHeading="Active shoreline listings"
      typeLinks={typeLinks}
    />
  );
}
