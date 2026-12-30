import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { PlatformLanding } from '../../components/PlatformLanding';
import { AreaBoard } from '../../components/AreaBoard';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { pageByPath } from '../../lib/seo-catalog.mjs';
import { SoldNearby } from '../../components/SoldNearby';
import { AreaFaq } from '../../components/AreaFaq';
import { AssetPresetBar } from '../../components/AssetPresetBar';
import { AssetHubBand } from '../../components/AssetHubBand';
import { AssetHubSearch } from '../../components/AssetHubSearch';
import { areaFaqs } from '../../lib/area-faqs.mjs';
import { searchActiveResidential } from '../../lib/active-listings.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Lake Huron and Lake Erie Waterfront Homes for Sale',
  'Waterfront homes and cottages for sale in Southwestern Ontario, from Grand Bend and Bayfield on Lake Huron to Long Point on Lake Erie. PRIME listings.',
  '/waterfront',
);

export default async function WaterfrontPage() {
  const related = pageByPath('/waterfront/')?.related || [];
  const snapshot = await searchActiveResidential({ city: 'Lambton Shores', asset: 'residential', transaction: 'sale', waterfront: '1' }, { env: process.env });
  const listings = (snapshot.listings || []).filter((row: { waterfront?: string | boolean }) => row.waterfront === 'Yes' || row.waterfront === true).slice(0, 6);
  return (
    <PlatformLanding
      image="/images/areas/area-waterfront.jpg"
      imageAlt="Lake Huron shoreline at sunset photographed by PRIME Media"
      eyebrow="Asset class"
      title="Waterfront Homes and Cottages for Sale in Southwestern Ontario"
      lede="Waterfront is an asset class. Lake Huron living, from Grand Bend to Bayfield, and Lake Erie at Long Point, priced for shoreline, season, and setting."
      actions={[
        { href: '#area-alert', label: 'Talk with a waterfront specialist' },
        { href: '/home-valuation/?type=waterfront&area=Grand%20Bend%20to%20Bayfield', label: "What's my home worth?", secondary: true },
      ]}
      valueHref="/home-valuation/?type=waterfront&area=Grand%20Bend%20to%20Bayfield"
      path="/waterfront/"
      crumb="Waterfront"
      heroClassName="is-asset-hub"
      lead={(
        <AssetHubSearch
          heading="Search waterfront homes and cottages"
          lede="Filter shoreline listings, then open the map for Grand Bend, Bayfield, Goderich, and Long Point."
          mapHref="/listings/?view=map&asset=recreational&waterfront=1"
          hidden={{ asset: 'recreational', waterfront: '1', transaction: 'sale' }}
          placeholder="Search a shore, town, or MLS..."
        />
      )}
      proof="Shoreline homes and cottages, with a specialist who knows the lakes and the communities along them."
      points={[
        { title: 'Better pricing', body: 'Shoreline, season, and setting are priced for the people buying and the people selling, not treated like an ordinary house.' },
        { title: 'Better marketing', body: 'Retreats and cottages are shown the way a buyer actually experiences them, including the light at the end of the day.' },
        { title: 'Dedicated specialists', body: 'Recreational property stays with people who know the lakes and the communities along them.' },
      ]}
    >
      <AssetPresetBar
        label="Waterfront searches"
        links={[
          { href: '/grand-bend/', label: 'Grand Bend' },
          { href: '/bayfield/', label: 'Bayfield' },
          { href: '/goderich/waterfront/', label: 'Goderich' },
          { href: '/long-point/waterfront/', label: 'Long Point' },
          { href: '/featured-listings/?collection=waterfront', label: 'Featured waterfront' },
        ]}
      />
      <AssetHubBand
        whyTitle="Why PRIME for waterfront"
        why={[
          { title: 'For buyers', body: 'Shoreline, access, season, and setbacks are checked before a view stands in for the whole decision.' },
          { title: 'For sellers', body: 'The property is shown from the water and the air, with the setting buyers actually compare.' },
          { title: 'Asset class, not a town', body: 'Waterfront is a property class. Grand Bend, Bayfield, Goderich, and Long Point are different shores inside that class, not the category itself.' },
        ]}
        specialistHref="/agents/justin-konikow/"
        specialistName="Justin Konikow and Shannon Grogan"
        specialistRole="Co-founders, PRIME Real Estate"
        specialistPhoto="/shared/assets/agents/jk.png"
        specialistBenefit="Waterfront clients get a specialist who can compare the shore, the access, and the community before the next showing."
        listings={listings}
        listingHeading="Active waterfront listings"
      />
      <AreaBoard board={{ area: 'lake-huron', city: 'Lambton Shores', type: 'waterfront' }} countLabel="active listings along this shore." />
      <section className="area-actions" data-cta-group="shore">
        <a data-cta="primary" data-hero-primary="" className="button" href="/home-valuation/?type=waterfront&area=Grand%20Bend%20to%20Bayfield">What&apos;s my home worth?</a>
        <a data-cta="secondary" className="button secondary" href="#area-alert">Ask PRIME to watch this area</a>
      </section>
      <section className="page">
        <SpecialistInquiry sourcePage="/waterfront/" assetClass="waterfront" heading="Talk with a waterfront specialist" showAgreement watchOffer watchLabel="Ask PRIME to watch this" area="Lake Huron" criteria="Lake Huron and Lake Erie waterfront" submitLabel="Send to a waterfront specialist" extraFields={[{ name: 'shore', label: 'Lake, shore, or community' }]} />
      </section>
      <section className="area-about" data-area-about="true">
        <h2>About this shore</h2>
        <details>
          <summary>Read about this shore</summary>
          <p className="asset-intro">Waterfront property is about more than the view. From the beaches of Grand Bend and Bayfield to the bluffs near Goderich, every stretch of Lake Huron shoreline is different, and so are the rules that come with it. PRIME helps buyers and sellers understand documented lake access, erosion and setbacks, year-round or seasonal roads, and municipal services or well and septic. When you sell, our in-house media team shows the property and its setting the way buyers want to see it, from the water and from the air. Tell us what you&apos;re looking for, and we&apos;ll watch the shore for you.</p>
          <p>The Lake Huron shore from Grand Bend to Bayfield runs through Lambton Shores, a short stretch of South Huron, and Bluewater. Grand Bend Beach and the marina sit at the south end. Bayfield sits at the mouth of the Bayfield River. On Lake Erie, <Link href="/long-point/waterfront/">Long Point waterfront</Link> is the other shore PRIME covers, near Port Rowan.</p>
          <p><Link href="/grand-bend/">Grand Bend</Link> · <Link href="/bayfield/">Bayfield</Link> · <Link href="/goderich/waterfront/">Goderich</Link> · <Link href="/long-point/waterfront/">Long Point</Link> · <Link href="/recreational/">Recreational property</Link></p>
        </details>
        <AreaFaq items={areaFaqs('Waterfront')} />
      </section>
      <SoldNearby city="Lambton Shores" area="Lake Huron" />
      <h2>Waterfront communities</h2>
      <ul className="platform-links">
        {related.map((href: string) => (
          <li key={href}><Link href={href}>{href.split('/').filter(Boolean).join(' / ').replace(/-/g, ' ')}</Link></li>
        ))}
      </ul>
    </PlatformLanding>
  );
}
