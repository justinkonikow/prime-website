import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { DeferredListings } from '../../../components/DeferredListings';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';
import { TITLES } from '../../../lib/page-titles.mjs';

const hero = areaHero('lake-huron');
const copy = `The Lake Huron shore from Grand Bend to Bayfield offers a lot in one short drive up Highway 21.

At the south end, Grand Bend in Lambton Shores is known for its main beach and lively main strip. Grand Bend Beach and Grand Bend Marina have earned Blue Flag certification for 18 years in a row. Just south of town, Pinery Provincial Park protects 10 km of sand beach, rare oak savanna and coastal dunes, with trails for walking, biking and cross-country skiing.

Heading north, the shore passes cottage communities like Southcott Pines, crosses a short stretch of South Huron, and enters Bluewater, home to St. Joseph and the heritage village of Bayfield. Bayfield sits at the mouth of the Bayfield River, with a harbour, a historic Main Street and the popular Pier Beach.

Shoreline here ranges from sandy beach to high bluffs, and the sunsets face west over the lake. Before you buy, confirm documented lake access, erosion and setback rules, and whether the property runs on municipal services or a well and septic.`;

export const metadata = pageMeta(
  TITLES.lakeHuron,
  'Lake Huron waterfront, cottages and homes from Grand Bend to Bayfield. Blue Flag beaches, Pinery Park and heritage Bayfield. Watched by PRIME.',
  '/areas/lake-huron-waterfront',
  false,
);

const typeLinks = [
  { href: '/areas/grand-bend-homes/', label: 'Grand Bend homes and cottages' },
  { href: '/areas/bayfield-homes/', label: 'Bayfield homes' },
  { href: '/areas/goderich-waterfront/', label: 'Goderich waterfront' },
  { href: '/grand-bend/waterfront/', label: 'Grand Bend waterfront' },
  { href: '/bayfield/waterfront/', label: 'Bayfield waterfront' },
  { href: '/lambton-shores/', label: 'Lambton Shores' },
];

export default function LakeHuronPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="Locally owned · Global reach"
      title="Lake Huron living, from Grand Bend to Bayfield."
      lede="Lambton Shores, South Huron, and Bluewater on one shore page."
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=waterfront&area=Grand%20Bend%20to%20Bayfield"
      guide={copy}
      copyApproved
      specialist={specialistArea('waterfront')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="lake-huron" heading="Active shoreline listings" statLabel="active listings in Lambton Shores, South Huron, and Bluewater." emptyNote="New shoreline listings are not in this search right now. Leave your email and the PRIME team will watch Grand Bend and Bayfield with you." />}
      sourcePage="/areas/lake-huron-waterfront/"
      assetClass="waterfront"
      area="Grand Bend to Bayfield"
      soldCity="Grand Bend"
      criteria="Active listings in Lambton Shores, South Huron, and Bluewater"
      alertHeading="Ask PRIME to watch the shore"
      inquiryHeading="Ask a PRIME waterfront specialist"
      listingsHeading="Active shoreline listings"
      typeLinks={typeLinks}
    />
  );
}
