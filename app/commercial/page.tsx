import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { TITLES } from '../../lib/page-titles.mjs';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { pageByPath } from '../../lib/seo-catalog.mjs';
import { humanPathLabel } from '../../lib/path-label.mjs';
import { commercialAwardSentence } from '../../lib/seller-copy.mjs';
import { AssetPresetBar } from '../../components/AssetPresetBar';
import { AssetClassBoard } from '../../components/AssetClassBoard';
import { AssetHubSearch } from '../../components/AssetHubSearch';
import { AreaBoard } from '../../components/AreaBoard';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  TITLES.commercial,
  'Buy, sell, or invest in retail, industrial, multi-family, and income-producing property with a PRIME commercial specialist in Southwestern Ontario.',
  '/commercial',
);

export default function CommercialPage() {
  const related = pageByPath('/commercial/')?.related || [];
  return (
    <PlatformLanding
      image="/images/communities/poi-oxford-county.jpg"
      imageAlt="Oxford County landmark photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Commercial property and investments, handled properly."
      lede="Commercial real estate starts with the business, not the building."
      actions={[
        { href: '#area-alert', label: 'Talk with a commercial specialist' },
        { href: '#commercial-listings', label: 'Explore commercial listings', secondary: true },
      ]}
      valueHref="/home-valuation/?type=commercial&area=Southwestern%20Ontario"
      path="/commercial/"
      crumb="Commercial"
      reviewSlot="commercial"
      heroClassName="is-commercial is-asset-hub"
      lead={(
        <AssetHubSearch
          heading="Search commercial property"
          lede="Filter retail, industrial, office, and multi-family listings, then open the map for the business location."
          mapHref="/listings/?view=map&asset=commercial"
          hidden={{ asset: 'commercial', transaction: 'sale' }}
          placeholder="Search a city, use, or MLS..."
        />
      )}
      proof="Commercial work starts with the business, the use, and the numbers behind the building."
      points={[
        { title: 'Better pricing', body: 'The price follows the income, the use, and the location, for owners and for buyers.' },
        { title: 'Better marketing', body: 'The property is presented to the right buyers, tenants, and investors, not buried in a generic listing.' },
        { title: 'Dedicated specialists', body: 'Commercial work stays with people who know retail, industrial, multi-family, and income property.' },
      ]}
    >
      <AssetPresetBar
        label="Commercial searches"
        links={[
          { href: '/listings/?asset=commercial', label: 'Commercial search' },
          { href: '/london/commercial/', label: 'London commercial' },
          { href: '/featured-listings/?asset=commercial', label: 'Featured commercial' },
          { href: '/investing/', label: 'Investing' },
        ]}
      />
      <AssetClassBoard
        kind="commercial"
        whyTitle="Why PRIME for commercial property"
        why={[
          { title: 'For buyers and tenants', body: 'Use, zoning, access, and the numbers behind the building come before a generic comparison.' },
          { title: 'For owners', body: 'The property is presented to the buyers, tenants, and investors who can actually use it.' },
          { title: 'Local context', body: 'London retail, industrial, and multi-family searches are scoped to the business, not a house average.' },
        ]}
        listingHeading="Active commercial listings"
        listingId="commercial-listings"
        specialistBenefit="Commercial clients get a specialist who starts with the business, the use, and the site constraints."
      />
      <AreaBoard board={{ area: 'london-commercial', city: 'London', type: 'commercial' }} />
      <div className="listing-stack">
        <div className="specialist-block">
          <p className="asset-intro">PRIME&apos;s commercial team helps owners, investors and tenants buy, sell and lease industrial, retail, office, multi-family and development property across London and Southwestern Ontario. We look at the intended use, zoning, leases, operating costs and the numbers behind them, then use our platform and in-house media team to reach the right buyers or tenants. {commercialAwardSentence() ? commercialAwardSentence() + ' ' : ''}Tell us about your property or your search, and a PRIME commercial specialist will follow up.</p>
          <p><Link href="/london/commercial/">London commercial real estate</Link></p>
          <SpecialistInquiry sourcePage="/commercial/" assetClass="commercial" heading="Talk with a commercial specialist" showAgreement submitLabel="Send to a commercial specialist" extraFields={[{ name: 'use', label: 'Intended use' }, { name: 'deal', label: 'Buy, sell, or lease' }]} />
        </div>
        <div className="listings-block">
          <h2>Where to go next</h2>
          <ul className="platform-links">
            {related.map((href: string) => (
              <li key={href}><Link href={href}>{humanPathLabel(href)}</Link></li>
            ))}
          </ul>
        </div>
      </div>
    </PlatformLanding>
  );
}
