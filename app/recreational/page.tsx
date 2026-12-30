import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { TITLES } from '../../lib/page-titles.mjs';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { AssetPresetBar } from '../../components/AssetPresetBar';
import { AssetHubBand } from '../../components/AssetHubBand';
import { AssetHubSearch } from '../../components/AssetHubSearch';
import { AreaBoard } from '../../components/AreaBoard';
import { searchActiveResidential } from '../../lib/active-listings.mjs';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  TITLES.recreational,
  'Seasonal cottages, bush lots, trail and hunting land, and rural acreage across Southwestern Ontario. A PRIME specialist follows up.',
  '/recreational',
);

export default async function RecreationalPage() {
  const snapshot = await searchActiveResidential({ city: 'All Ontario', asset: 'residential', transaction: 'sale', waterfront: '1' }, { env: process.env });
  const waterfront = (snapshot.listings || []).filter((row: { waterfront?: string | boolean; propertySubType?: string | null }) => row.waterfront === 'Yes' || row.waterfront === true);
  const cottages = waterfront.filter((row: { propertySubType?: string | null }) => /cottage|recreational/i.test(String(row.propertySubType || '')));
  const listings = (cottages.length ? cottages : waterfront).slice(0, 6);
  return (
    <PlatformLanding
      image="/images/communities/poi-norfolk-long-point.jpg"
      imageAlt="Long Point beach and lighthouse photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Recreational property."
      lede="Some properties are for living, and some are for getting away."
      actions={[
        { href: '#area-alert', label: 'Talk with a PRIME specialist' },
        { href: '/waterfront/', label: 'Talk to a waterfront & cottage specialist', secondary: true },
      ]}
      valueHref="/home-valuation/?type=recreational&area=Southwestern%20Ontario"
      path="/recreational/"
      crumb="Recreational"
      heroClassName="is-asset-hub"
      lead={(
        <AssetHubSearch
          heading="Search recreational property"
          lede="Look for cottages, bush, and acreage, then open the map for access, season, and setting."
          mapHref="/listings/?view=map&asset=recreational"
          hidden={{ asset: 'recreational', transaction: 'sale' }}
          placeholder="Search a lake, town, or MLS..."
        />
      )}
      proof="Cottages, bush, and acreage stay with a specialist who knows access, season, and permitted use."
      points={[
        { title: 'Better pricing', body: 'Access, season, and permitted use are part of the price, for the person buying and the person selling.' },
        { title: 'Better marketing', body: 'Cottages, bush, and acreage are shown to buyers who are looking for this kind of property.' },
        { title: 'A specialist', body: 'A PRIME specialist helps with the questions that come with recreational land before you buy or list.' },
      ]}
    >
      <AssetPresetBar
        label="Recreational searches"
        links={[
          { href: '/waterfront/', label: 'Waterfront' },
          { href: '/grand-bend/residential/', label: 'Grand Bend' },
          { href: '/long-point/waterfront/', label: 'Long Point' },
          { href: '/home-valuation/?type=recreational&area=Southwestern%20Ontario', label: 'Recreational valuation' },
        ]}
      />
      <AssetHubBand
        whyTitle="Why PRIME for recreational property"
        why={[
          { title: 'For buyers', body: 'Access, season, zoning, and permitted use are checked before a weekend plan becomes an offer.' },
          { title: 'For sellers', body: 'Cottages, bush, and acreage are shown to buyers who are looking for this kind of property.' },
          { title: 'Local context', body: 'Lake Huron, Lake Erie, and inland retreats each have their own access and buyer pool.' },
        ]}
        specialistHref="/agents/justin-konikow/"
        specialistName="Justin Konikow and Shannon Grogan"
        specialistRole="Co-founders, PRIME Real Estate"
        specialistPhoto="/shared/assets/agents/jk.png"
        specialistBenefit="Recreational clients get a specialist who can compare access, season, and permitted use before the next step."
        listings={listings}
        listingHeading="Active recreational listings"
      />
      <AreaBoard board={{ city: 'Long Point', type: 'waterfront' }} />
      <p className="asset-intro">Recreational property covers seasonal cottages, bush lots and woodlands, trail and hunting land, and rural acreage for weekends and future plans. Each one comes with its own questions: road access in every season, zoning and permitted uses, conservation authority rules, and what you can build. PRIME helps you answer them before you buy, and helps sellers reach buyers looking for exactly this kind of escape. Tell us what you have in mind, and a PRIME specialist will send properties that fit or a free opinion of what yours is worth.</p>
      <p>
        <Link href="/waterfront/">Waterfront</Link>
        {' · '}
        <Link href="/grand-bend/residential/">Grand Bend</Link>
        {' · '}
        <Link href="/long-point/waterfront/">Long Point</Link>
      </p>
      <SpecialistInquiry sourcePage="/recreational/" assetClass="waterfront" heading="Talk with a PRIME specialist" showAgreement submitLabel="Send to a waterfront & recreational specialist" extraFields={[{ name: 'kind', label: 'Cottage, bush, trail, or acreage' }]} />
    </PlatformLanding>
  );
}
