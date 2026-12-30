import { pageMeta } from '../../components/seo';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { AssetPresetBar } from '../../components/AssetPresetBar';
import { AssetHubBand } from '../../components/AssetHubBand';
import { AssetHubSearch } from '../../components/AssetHubSearch';
import { AreaBoard } from '../../components/AreaBoard';
import { searchActiveResidential } from '../../lib/active-listings.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Estate Properties | PRIME Real Estate',
  'Buy or sell estate properties with a PRIME specialist. Estates are an asset class, with land, setting, and privacy reviewed together.',
  '/estates',
);

export default async function EstatesPage() {
  const snapshot = await searchActiveResidential({ city: 'All Ontario', asset: 'residential', transaction: 'sale' }, { env: process.env });
  const listings = (snapshot.listings || []).filter((row: { listPrice?: number | null }) => Number(row.listPrice) >= 1000000).slice(0, 6);
  return (
    <PlatformLanding
      image="/images/communities/poi-huron-county.jpg"
      imageAlt="Huron County lighthouse photographed by PRIME Media"
      eyebrow="Asset class"
      title="Estate properties, with land and setting in view."
      lede="Estates are a property class. Land, privacy, and the buildings are reviewed together, separate from any one town."
      actions={[
        { href: '#area-alert', label: 'Talk with an estate specialist' },
        { href: '/luxury/', label: 'Luxury homes', secondary: true },
      ]}
      valueHref="/home-valuation/?type=residential"
      path="/estates/"
      crumb="Estates"
      heroClassName="is-asset-hub"
      lead={(
        <AssetHubSearch
          heading="Search estate properties"
          lede="Start with acreage, setting, and price, then open the map for estate and premier listings."
          mapHref="/listings/?view=map&minPrice=1000000"
          hidden={{ minPrice: '1000000', transaction: 'sale' }}
          placeholder="Search a county, road, or MLS..."
        />
      )}
      proof="Estate clients get a specialist who can read the land, the buildings, and the buyer pool together."
      points={[
        { title: 'For buyers', body: 'Access, outbuildings, privacy, and services are checked before the grounds stand in for the whole property.' },
        { title: 'For sellers', body: 'The estate is shown as land and residence together, with media that explains the setting buyers compare.' },
        { title: 'Dedicated specialists', body: 'Estate work stays with people who handle premier and rural properties, not a single geographic market.' },
      ]}
    >
      <AssetPresetBar
        label="Estate searches"
        links={[
          { href: '/listings/?minPrice=1000000', label: 'Estate search' },
          { href: '/luxury/', label: 'Luxury' },
          { href: '/farms/', label: 'Farms and land' },
          { href: '/featured-listings/?collection=luxury', label: 'Featured estates' },
        ]}
      />
      <AssetHubBand
        whyTitle="Why PRIME for estates"
        why={[
          { title: 'For buyers', body: 'Land, services, and privacy are part of the first review, before a showing is treated as a simple house tour.' },
          { title: 'For sellers', body: 'The launch explains the residence, the grounds, and the buyer who is looking for this class of property.' },
          { title: 'Asset class, not a town', body: 'Estates can sit in several counties. The hub stays a property class, separate from the geographic markets.' },
        ]}
        specialistHref="/agents/justin-konikow/"
        specialistName="Justin Konikow and Shannon Grogan"
        specialistRole="Co-founders, PRIME Real Estate"
        specialistPhoto="/shared/assets/agents/jk.png"
        specialistBenefit="Estate clients get a specialist who can compare land, buildings, and negotiation before the next step."
        listings={listings}
        listingHeading="Active estate listings"
      />
      <AreaBoard board={{ city: 'London', type: 'residential' }} />
      <section className="page">
        <SpecialistInquiry sourcePage="/estates/" assetClass="luxury" heading="Talk with an estate specialist" showAgreement submitLabel="Send to an estate specialist" extraFields={[{ name: 'acreage', label: 'Approximate acreage or setting' }]} />
      </section>
    </PlatformLanding>
  );
}
