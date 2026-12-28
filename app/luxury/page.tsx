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
  'Luxury Homes | PRIME Real Estate',
  'Buy or sell luxury homes with a PRIME specialist. Luxury is an asset class, with pricing, media, and negotiation built around the property.',
  '/luxury',
);

export default async function LuxuryPage() {
  const snapshot = await searchActiveResidential({ city: 'All Ontario', asset: 'residential', transaction: 'sale' }, { env: process.env });
  const listings = (snapshot.listings || []).filter((row: { listPrice?: number | null }) => Number(row.listPrice) >= 1000000).slice(0, 6);
  return (
    <PlatformLanding
      image="/images/communities/poi-perth-county.jpg"
      imageAlt="Ontario Street in downtown Stratford"
      eyebrow="Asset class"
      title="Luxury homes, handled as their own asset class."
      lede="Luxury is a property class, priced and marketed for the buyer pool that compares finish, setting, and discretion."
      actions={[
        { href: '#area-alert', label: 'Talk with a luxury specialist' },
        { href: '/home-valuation/?type=residential', label: "What's my home worth?", secondary: true },
      ]}
      valueHref="/home-valuation/?type=residential"
      path="/luxury/"
      crumb="Luxury"
      heroClassName="is-asset-hub"
      lead={(
        <AssetHubSearch
          heading="Search luxury homes"
          lede="Start with a city or price, then open the map for premier residential listings."
          mapHref="/listings/?view=map&minPrice=1000000"
          hidden={{ minPrice: '1000000', transaction: 'sale' }}
          placeholder="Search a city, street, or MLS..."
        />
      )}
      proof="Luxury listings stay with a specialist who can compare finish, setting, and the buyer pool before the next showing."
      points={[
        { title: 'For buyers', body: 'Finish, privacy, and setting are compared before a photograph stands in for the whole decision.' },
        { title: 'For sellers', body: 'The home is presented with editorial media and a launch aimed at the buyers who actually shop this class.' },
        { title: 'Dedicated specialists', body: 'Luxury stays with people who price and negotiate premier homes, separate from a geographic market page.' },
      ]}
    >
      <AssetPresetBar
        label="Luxury searches"
        links={[
          { href: '/listings/?minPrice=1000000', label: 'Luxury search' },
          { href: '/estates/', label: 'Estates' },
          { href: '/featured-listings/?collection=luxury', label: 'Featured luxury' },
          { href: '/waterfront/', label: 'Waterfront' },
        ]}
      />
      <AssetHubBand
        whyTitle="Why PRIME for luxury"
        why={[
          { title: 'For buyers', body: 'The search starts with the property class, the setting, and the questions a premier home has to answer.' },
          { title: 'For sellers', body: 'Pricing and media are built for buyers comparing luxury homes, with a quieter path when discretion matters.' },
          { title: 'Asset class, not a town', body: 'Luxury is a property class. London, Stratford, and the lake shores can each hold luxury homes without becoming the category.' },
        ]}
        specialistHref="/agents/justin-konikow/"
        specialistName="Justin Konikow and Shannon Grogan"
        specialistRole="Co-founders, PRIME Real Estate"
        specialistPhoto="/shared/assets/agents/jk.png"
        specialistBenefit="Luxury clients get a specialist who can compare finish, setting, and negotiation before the next step."
        listings={listings}
        listingHeading="Active luxury listings"
      />
      <AreaBoard board={{ city: 'London', type: 'residential' }} />
      <section className="page">
        <SpecialistInquiry sourcePage="/luxury/" assetClass="luxury" heading="Talk with a luxury specialist" showAgreement submitLabel="Send to a luxury specialist" extraFields={[{ name: 'setting', label: 'City, setting, or property type' }]} />
      </section>
    </PlatformLanding>
  );
}
