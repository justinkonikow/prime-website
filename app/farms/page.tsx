import { pageMeta } from '../../components/seo';
import { TITLES } from '../../lib/page-titles.mjs';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { AssetPresetBar } from '../../components/AssetPresetBar';
import { AssetClassBoard } from '../../components/AssetClassBoard';
import { AssetHubSearch } from '../../components/AssetHubSearch';
import { AreaBoard } from '../../components/AreaBoard';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  TITLES.farms,
  'Buy or sell agricultural acreage, rural estates, and working farmland with a PRIME farm and land specialist across Southwestern Ontario.',
  '/farms',
);

export default function FarmsPage() {
  return (
    <PlatformLanding
      image="/images/homepage/asset-farms.jpg"
      imageAlt="Aerial view of rural acreage photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Farms and land, with specialists who know the ground."
      lede="Farms are businesses, homes and legacies all at once, and selling or buying one takes more than a real estate licence."
      actions={[
        { href: '#area-alert', label: 'Talk with a farm and land specialist' },
        { href: '/home-valuation/?type=farms_land', label: 'Talk to a farm specialist', secondary: true },
      ]}
      valueHref="/home-valuation/?type=farms_land"
      path="/farms/"
      crumb="Farms and land"
      heroClassName="is-asset-hub"
      lead={(
        <AssetHubSearch
          heading="Search farms and land"
          lede="Start with acreage, operation, and county, then open the map for current farm and land listings."
          mapHref="/listings/?view=map&asset=farm"
          hidden={{ asset: 'farm', transaction: 'sale' }}
          placeholder="Search a county, road, or MLS..."
        />
      )}
      proof="Farms and land are priced from the operation, the ground, and the local market."
      points={[
        { title: 'Better pricing', body: 'Pricing starts from the land, the operation, and the local market, not a generic city average.' },
        { title: 'Better marketing', body: 'Acreage, rural estates, and working farms are presented with photography and a story buyers can actually use.' },
        { title: 'Dedicated specialists', body: 'You work with people who handle farms and land, whether you are buying the next property or selling one.' },
      ]}
    >
      <AssetPresetBar
        label="Farm and land searches"
        links={[
          { href: '/listings/?asset=farm', label: 'Farm and land search' },
          { href: '/featured-listings/?asset=farm', label: 'Featured farms' },
          { href: '/home-valuation/?type=farms_land', label: 'Farm valuation' },
        ]}
      />
      <AssetClassBoard
        kind="farm"
        whyTitle="Why PRIME for farms and land"
        why={[
          { title: 'For buyers', body: 'Soils, drainage, buildings, access, and how the land is used are part of the first review.' },
          { title: 'For sellers', body: 'The operation is presented as a working property, not as a generic acreage listing.' },
          { title: 'Local context', body: 'Huron, Middlesex, Perth, Oxford, and Lambton farms do not share one buyer pool.' },
        ]}
        listingHeading="Active farm and land listings"
        specialistBenefit="Farm clients get a specialist who can read the operation, the ground, and the local market together."
      />
      <AreaBoard board={{ area: 'huron-farms', city: 'Huron East', type: 'land' }} />
      <div className="listing-stack">
        <div className="specialist-block">
          <p className="asset-intro">PRIME&apos;s agricultural team includes people who farm. We help you look at the whole operation: soils and drainage, buildings and their condition, access, any leases or quota, and how the property fits your plans. Across Huron, Middlesex, Perth, Oxford, Lambton and beyond, we work with cash-crop operators, livestock farmers, hobby farmers and families passing on the home farm. Tell us what you need, and a PRIME farm specialist will send matching properties or a confidential opinion of value.</p>
          <SpecialistInquiry sourcePage="/farms/" assetClass="farms_land" heading="Talk with a farm and land specialist" showAgreement submitLabel="Send to a farm specialist" extraFields={[{ name: 'acreage', label: 'Approximate acreage' }, { name: 'operation', label: 'How the land is used' }]} />
        </div>
      </div>
    </PlatformLanding>
  );
}
