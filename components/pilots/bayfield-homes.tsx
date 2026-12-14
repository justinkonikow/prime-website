import { pageMeta } from '../seo';
import { AreaPilot } from '../AreaPilot';
import { DeferredListings } from '../DeferredListings';
import { areaHero } from '../../lib/area-heroes.mjs';
import { specialistArea } from '../../lib/specialist-routing.mjs';
import { TITLES } from '../../lib/page-titles.mjs';
import { pageByPath } from '../../lib/seo-catalog.mjs';
import { visibleHeading } from '../../lib/page-heading.mjs';

const hero = areaHero('bayfield', 'residential');
const copy = `Bayfield is one of the prettiest villages on Lake Huron, and its history shows. It was founded in 1832, declared a heritage conservation district in 1982, and today its historic Main Street is lined with well-kept old buildings, boutique shops, galleries and restaurants, including the Little Inn, which has welcomed travellers since the 1800s.

The village sits at the mouth of the Bayfield River, with a harbour and marina, and Pier Beach is a summer favourite, with a lifesaving station, parking and washrooms. Clan Gregor Square and the restored Town Hall are at the heart of community life.

Bayfield is part of the Municipality of Bluewater, which formed in 2001 when Bayfield joined Hensall, Zurich and the townships of Stanley and Hay. Homes range from cottages and village houses to properties on the bluffs above the lake.

Heritage rules can affect renovations in the village core, and lakefront lots may face erosion and setback limits. A PRIME specialist can help you sort that out before you make an offer, or before you list.`;

export const metadata = pageMeta(
  TITLES.bayfield,
  'Bayfield, Ontario homes and cottages for sale in Bluewater. Heritage Main Street, harbour and Pier Beach on Lake Huron. Get listings by email from PRIME.',
  '/bayfield/residential/',
);

const typeLinks = [
  { href: '/bayfield/waterfront/', label: 'Bayfield waterfront' },
  { href: '/bayfield/vacant-land/', label: 'Bayfield vacant land' },
];

const faqs = [
  { q: 'Where is Bayfield?', a: 'Bayfield is a heritage village in the Municipality of Bluewater, at the mouth of the Bayfield River on Lake Huron.' },
  { q: 'What is the village known for?', a: 'Historic Main Street, the harbour and marina, and Pier Beach.' },
  { q: 'Do older buildings have extra rules?', a: 'Heritage rules can affect renovations in the village core, and lakefront lots may face erosion and setback limits.' },
  { q: 'Who can walk through that with me?', a: 'A Bayfield specialist at PRIME can sort those questions out before you make an offer or before you list.' },
];

export default function BayfieldHomesPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="Full-service brokerage"
      title={visibleHeading(pageByPath('/bayfield/residential/'))}
      lede="Bayfield homes for sale: a heritage village on Lake Huron."
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=waterfront&area=Bayfield"
      guide={copy}
      copyApproved
      specialist={specialistArea('waterfront')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="bayfield" heading="Active Bayfield listings" statLabel="active listings in Bayfield." emptyNote="New Bayfield listings are not in this search right now. Leave your email and the PRIME team will watch Bayfield with you." />}
      sourcePage="/bayfield/residential/"
      countArea="bayfield"
      faqs={faqs}
      assetClass="waterfront"
      area="Bayfield"
      criteria="Bayfield homes and waterfront in Bluewater"
      alertHeading="Ask PRIME to watch Bayfield"
      inquiryHeading="Ask the PRIME team"
      listingsHeading="Active Bayfield listings"
      typeLinks={typeLinks}
    />
  );
}
