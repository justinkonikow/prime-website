import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { DeferredListings } from '../../../components/DeferredListings';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';
import { TITLES } from '../../../lib/page-titles.mjs';

const hero = areaHero('byron');
const copy = `Byron started out as its own village and joined the City of London in 1961, and it still feels like a village. It sits in London's southwest corner along the Thames River, with the neighbourhood's shops and everyday services centred around Commissioners Road and Boler Road.

Springbank Park, the largest park in London, runs along the river, with paved trails and Storybook Gardens for young families. In winter, Boler Mountain offers skiing, snowboarding and tubing minutes from home, and mountain biking once the snow melts.

Over the decades, Byron has grown out from the original village into newer subdivisions that reach south toward Southdale Road and west toward Wickerson Road, with farmland and woodlots just beyond. That gives buyers a real choice, from older homes near the village core to newer family streets.

Byron has public and Catholic elementary schools in the neighbourhood. Confirm current school boundaries with the Thames Valley District School Board or the London District Catholic School Board before you buy.

Selling in Byron? Find out what your home is worth today from a PRIME specialist who knows the streets.`;

export const metadata = pageMeta(
  TITLES.byron,
  'Byron homes for sale in southwest London, Ontario, near Springbank Park and Boler Mountain. Get listings by email or a free home value from PRIME.',
  '/areas/byron',
  false,
);

const typeLinks = [
  { href: '/london/', label: 'London' },
  { href: '/london/residential/', label: 'London homes' },
  { href: '/areas/london-commercial/', label: 'London commercial' },
  { href: '/areas/lake-huron-waterfront/', label: 'Lake Huron shore' },
  { href: '/areas/huron-county-farms/', label: 'Huron County farms' },
  { href: '/areas/grand-bend-homes/', label: 'Grand Bend homes and cottages' },
];

export default function ByronPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="Locally owned · Global reach"
      title="Byron homes for sale: village feel, London address."
      lede="A London neighbourhood for people buying or selling in Byron."
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=residential&area=Byron"
      guide={copy}
      copyApproved
      specialist={specialistArea('residential')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="byron" heading="Active listings in Byron" statLabel="active listings in Byron." emptyNote="New Byron listings are not in this search right now. Leave your email and the PRIME team will watch Byron with you." />}
      sourcePage="/areas/byron/"
      assetClass="residential"
      area="Byron"
      soldCity="London"
      criteria="Active listings in Byron, London"
      alertHeading="Ask PRIME to watch Byron"
      inquiryHeading="Ask the PRIME team"
      listingsHeading="Active listings in Byron"
      typeLinks={typeLinks}
    />
  );
}
