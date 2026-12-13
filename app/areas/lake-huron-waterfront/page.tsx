import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { DeferredListings } from '../../../components/DeferredListings';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';
import { TITLES } from '../../../lib/page-titles.mjs';

const hero = areaHero('lake-huron');

export const metadata = pageMeta(
  TITLES.lakeHuron,
  'Waterfront and homes from Grand Bend in Lambton Shores to Bayfield in Bluewater. Ask the PRIME team to watch the shore.',
  '/areas/lake-huron-waterfront',
  false,
);

const typeLinks = [
  { href: '/grand-bend/', label: 'Grand Bend' },
  { href: '/grand-bend/residential/', label: 'Grand Bend homes' },
  { href: '/grand-bend/waterfront/', label: 'Grand Bend waterfront' },
  { href: '/bayfield/', label: 'Bayfield' },
  { href: '/bayfield/residential/', label: 'Bayfield homes' },
  { href: '/bayfield/waterfront/', label: 'Bayfield waterfront' },
  { href: '/lambton-shores/', label: 'Lambton Shores' },
];

export default function LakeHuronPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="Locally owned · Global reach"
      title="Lake Huron waterfront: Grand Bend to Bayfield."
      lede="Grand Bend is in Lambton Shores. Bayfield is in Bluewater. One page for the Lambton and Huron shore."
      hook="Homes for sale along the shore. Ask the PRIME team to watch both municipalities."
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=waterfront&area=Grand%20Bend%20to%20Bayfield"
      guide="Approved shore description for Grand Bend, Bayfield, and the communities between them."
      copyApproved={false}
      specialist={specialistArea('waterfront')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="lake-huron" heading="Active shoreline listings" statLabel="active listings in Lambton Shores and Bluewater." emptyNote="New shoreline listings are not in this search right now. Leave your email and the PRIME team will watch Grand Bend and Bayfield with you." />}
      sourcePage="/areas/lake-huron-waterfront/"
      assetClass="waterfront"
      area="Grand Bend to Bayfield"
      criteria="Active listings in Lambton Shores and Bluewater, from Grand Bend to Bayfield"
      alertHeading="Ask PRIME to watch the shore"
      inquiryHeading="Ask a PRIME waterfront specialist"
      listingsHeading="Active shoreline listings"
      typeLinks={typeLinks}
    />
  );
}
