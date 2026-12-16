import { pageMeta } from '../seo';
import { AreaPilot } from '../AreaPilot';
import { DeferredListings } from '../DeferredListings';
import { areaHero } from '../../lib/area-heroes.mjs';
import { specialistArea } from '../../lib/specialist-routing.mjs';
import { TITLES } from '../../lib/page-titles.mjs';
import { commercialAwardSentence } from '../../lib/seller-copy.mjs';

const hero = areaHero('london', 'commercial');
const award = commercialAwardSentence();
const copy = `London is the commercial centre of Southwestern Ontario. It sits at the junction of Highways 401 and 402, with direct routes to Toronto, Windsor and Sarnia and easy access to three U.S. border crossings. Western University, Fanshawe College and the city's major hospitals anchor a large education and health care sector, alongside manufacturing, financial services and technology.

That mix means London needs every kind of commercial property: industrial buildings and land near the highways, retail and mixed-use space, offices, multi-family investments and development sites.

PRIME's commercial team works on all of it, from land development to multi-family, industrial, retail and office${award ? ', and ' + award.replace(/\.$/, '') : ''}. Whether you're buying your first building, leasing space for a growing business or selling an investment, we start with your intended use, the zoning, the leases and the numbers, then bring the right specialist and our in-house media team to the deal.

Tell us what you need, and a PRIME commercial specialist will send matching properties or a confidential opinion of value.`;

export const metadata = pageMeta(
  TITLES.londonCommercial,
  'London, Ontario commercial real estate for sale and lease: industrial, retail, office, multi-family and land. Work with PRIME\'s commercial team.',
  '/london/commercial/',
);

const typeLinks = [
  { href: '/london/residential/', label: 'London homes' },
  { href: '/london/vacant-land/', label: 'London land' },
  { href: '/commercial/sell/', label: 'Sell commercial property' },
  { href: '/commercial/properties/', label: 'Commercial property search' },
];

const faqs = [
  { q: 'Where does London commercial property sit?', a: 'London is the commercial centre of Southwestern Ontario, at the junction of Highways 401 and 402, with routes to Toronto, Windsor and Sarnia.' },
  { q: 'What kinds of property does this cover?', a: 'Industrial buildings and land, retail and mixed-use space, offices, multi-family investments and development sites.' },
  { q: 'How does a conversation start?', a: 'PRIME starts with the intended use, the zoning, the leases and the numbers, then brings a commercial specialist and the in-house media team.' },
  { q: 'Where do I search or sell?', a: 'Search commercial property for sale and for lease, or start a sale plan with PRIME Commercial.' },
];

export default function LondonCommercialPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="The PRIME platform"
      title="Commercial Real Estate in London, Ontario"
      lede="London commercial real estate: buy, sell or lease with PRIME."
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=commercial&area=London"
      guide={copy}
      copyApproved
      specialist={specialistArea('commercial')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="london-commercial" heading="Active London commercial listings" statLabel="active commercial listings in London." emptyNote="New London commercial listings are not in this search right now. Leave your email and a PRIME commercial specialist will follow up." />}
      sourcePage="/london/commercial/"
      countArea="london-commercial"
      faqs={faqs}
      assetClass="commercial"
      area="London"
      criteria="London commercial real estate"
      alertHeading="Ask PRIME to watch London commercial"
      inquiryHeading="Ask a PRIME commercial specialist"
      listingsHeading="Active London commercial listings"
      typeLinks={typeLinks}
    />
  );
}
