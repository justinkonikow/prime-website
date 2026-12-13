import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { DeferredListings } from '../../../components/DeferredListings';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';
import { TITLES } from '../../../lib/page-titles.mjs';

const hero = areaHero('grand-bend');
const copy = `Grand Bend is Lake Huron's classic beach town. It began as a mill village on the Ausable River and is now part of the Municipality of Lambton Shores, with a main beach and a main strip of shops, restaurants and nightlife that comes alive every summer. Grand Bend Beach and Grand Bend Marina have held Blue Flag certification for 18 years running.

Life here goes well beyond July. The Huron Country Playhouse brings live theatre to the edge of town, and Pinery Provincial Park, just to the south, offers 10 km of beach, forest trails, a 14 km bike trail and groomed cross-country ski trails in winter.

Around town you'll find year-round homes, seasonal cottages and beach communities such as Oakwood Park, Southcott Pines and Beach O' Pines. Some have private beaches or owners' associations with their own rules on access, services and road maintenance, so ask about them early.

Thinking of selling your Grand Bend home or cottage? Find out what it's worth from a PRIME specialist who knows the shore.`;

export const metadata = pageMeta(
  TITLES.grandBend,
  'Grand Bend homes, cottages and beach properties for sale in Lambton Shores. Blue Flag beach, Pinery Park and year-round living. Get matches from PRIME.',
  '/areas/grand-bend-homes',
);

const typeLinks = [
  { href: '/areas/lake-huron-waterfront/', label: 'Lake Huron shore' },
  { href: '/areas/bayfield-homes/', label: 'Bayfield homes' },
  { href: '/grand-bend/waterfront/', label: 'Grand Bend waterfront' },
  { href: '/areas/south-huron-farms/', label: 'Exeter and South Huron farms' },
];

export default function GrandBendHomesPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="Locally owned · Global reach"
      title="Grand Bend homes and cottages for sale."
      lede="Residential, cottage and waterfront listings in Grand Bend, Lambton Shores."
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=waterfront&area=Grand%20Bend"
      guide={copy}
      copyApproved
      specialist={specialistArea('waterfront')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="grand-bend" heading="Active Grand Bend listings" statLabel="active listings in Grand Bend." emptyNote="New Grand Bend listings are not in this search right now. Leave your email and the PRIME team will watch Grand Bend with you." />}
      sourcePage="/areas/grand-bend-homes/"
      assetClass="waterfront"
      area="Grand Bend"
      criteria="Grand Bend homes, cottages and waterfront in Lambton Shores"
      alertHeading="Ask PRIME to watch Grand Bend"
      inquiryHeading="Ask the PRIME team"
      listingsHeading="Active Grand Bend listings"
      typeLinks={typeLinks}
    />
  );
}
