import { pageMeta } from '../../../components/seo';
import { AreaPilot } from '../../../components/AreaPilot';
import { DeferredListings } from '../../../components/DeferredListings';
import { areaHero } from '../../../lib/area-heroes.mjs';
import { specialistArea } from '../../../lib/specialist-routing.mjs';
import { TITLES } from '../../../lib/page-titles.mjs';
import { commercialAwardSentence } from '../../../lib/seller-copy.mjs';

const hero = areaHero('london', 'commercial');
const award = commercialAwardSentence();
const copy = `London is the commercial centre of Southwestern Ontario. It sits at the junction of Highways 401 and 402, with direct routes to Toronto, Windsor and Sarnia and easy access to three U.S. border crossings. Western University, Fanshawe College and the city's major hospitals anchor a large education and health care sector, alongside manufacturing, financial services and technology.

That mix means London needs every kind of commercial property: industrial buildings and land near the highways, retail and mixed-use space, offices, multifamily investments and development sites.

PRIME's commercial team works on all of it, from land development to multifamily, industrial, retail and office${award ? ', and ' + award.replace(/\.$/, '') : ''}. Whether you're buying your first building, leasing space for a growing business or selling an investment, we start with your intended use, the zoning, the leases and the numbers, then bring the right specialist and our in-house media team to the deal.

Tell us what you need, and a PRIME commercial specialist will send matching properties or a confidential opinion of value.`;

export const metadata = pageMeta(
  TITLES.londonCommercial,
  'London, Ontario commercial real estate for sale and lease: industrial, retail, office, multifamily and land. Work with PRIME\'s commercial team.',
  '/areas/london-commercial',
);

const typeLinks = [
  { href: '/commercial/', label: 'Commercial' },
  { href: '/london/', label: 'London' },
  { href: '/london/commercial/', label: 'London commercial listings' },
  { href: '/areas/byron/', label: 'Byron' },
];

export default function LondonCommercialPage() {
  return (
    <AreaPilot
      image={hero.src}
      imageAlt={hero.alt}
      eyebrow="The PRIME platform"
      title="London commercial real estate: buy, sell or lease with PRIME."
      lede="Commercial property in the City of London."
      cta={{ href: '#area-alert', label: 'Ask PRIME to watch this' }}
      worthHref="/home-valuation/?type=commercial&area=London"
      guide={copy}
      copyApproved
      specialist={specialistArea('commercial')}
      stats={null}
      listings={[]}
      listingsSlot={<DeferredListings area="london-commercial" heading="Active London commercial listings" statLabel="active commercial listings in London." emptyNote="New London commercial listings are not in this search right now. Leave your email and a PRIME commercial specialist will follow up." />}
      sourcePage="/areas/london-commercial/"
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
