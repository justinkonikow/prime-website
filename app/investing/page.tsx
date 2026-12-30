import { pageMeta } from '../../components/seo';
import { PlatformLanding } from '../../components/PlatformLanding';
import { SpecialistInquiry } from '../../components/SpecialistInquiry';
import { quotesFor } from '../../lib/review-quotes.mjs';
import { AssetPresetBar } from '../../components/AssetPresetBar';
import { AssetClassBoard } from '../../components/AssetClassBoard';
import { AssetHubSearch } from '../../components/AssetHubSearch';
import { AreaBoard } from '../../components/AreaBoard';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'Real Estate Investing | PRIME Real Estate',
  'Multi-family, cash-flow, and portfolio advice for real estate investors in Southwestern Ontario. Off-market deal flow through PRIME.',
  '/investing',
);

export default function InvestingPage() {
  return (
    <PlatformLanding
      image="/images/areas/area-london.jpg"
      imageAlt="Downtown London streetscape photographed by PRIME Media"
      eyebrow="Investing"
      title="A platform for real estate investors."
      lede="PRIME works with investors on multi-family, cash flow, and the next property in a portfolio, including opportunities that never hit a public listing."
      actions={[{ href: '#area-alert', label: 'Talk with an investment specialist' }]}
      path="/investing/"
      crumb="Investing"
      heroClassName="is-asset-hub"
      lead={(
        <AssetHubSearch
          heading="Search income property"
          lede="Filter multi-family and commercial listings, then open the map before you underwrite the next hold."
          mapHref="/listings/?view=map&asset=commercial"
          hidden={{ asset: 'commercial', transaction: 'sale' }}
          placeholder="Search a city, asset, or MLS..."
        />
      )}
      proof="Portfolio, cash flow, and off-market opportunities, reviewed with an investment specialist."
      reviewSlot={quotesFor('commercial').length ? 'commercial' : ''}
      points={[
        { title: 'Multi-family', body: 'Apartments and small multi-family buildings are underwritten for the income, the expenses, and the plan for the hold.' },
        { title: 'Cash flow', body: 'A specialist walks through cap rate, cash flow, and what has to be true for the numbers to work.' },
        { title: 'Off-market deal flow', body: 'Some opportunities are shared privately. Tell PRIME the asset, the area, and the return you need.' },
        { title: 'Portfolio strategy', body: 'Buy, hold, refinance, or sell is a portfolio question. PRIME looks at the next move with the rest of what you own.' },
      ]}
    >
      <AssetPresetBar
        label="Investment searches"
        links={[
          { href: '/commercial/', label: 'Commercial property' },
          { href: '/listings/?asset=commercial', label: 'Income property search' },
          { href: '/featured-listings/?asset=commercial', label: 'Featured commercial' },
        ]}
      />
      <AssetClassBoard
        kind="commercial"
        whyTitle="Why PRIME for investors"
        why={[
          { title: 'For buyers', body: 'Income, expenses, and the hold plan are reviewed before a listing photo sets the story.' },
          { title: 'For owners', body: 'A sale, refinance, or next purchase is read against the rest of the portfolio.' },
          { title: 'Off-market context', body: 'Some opportunities are shared privately after the asset, area, and return are clear.' },
        ]}
        listingHeading="Active income listings"
        specialistBenefit="Investors get a specialist who can walk through cash flow, use, and the next portfolio move."
      />
      <AreaBoard board={{ area: 'london-commercial', city: 'London', type: 'commercial' }} />
      <SpecialistInquiry sourcePage="/investing/" assetClass="commercial" heading="Talk with an investment specialist" showAgreement submitLabel="Send to an investment specialist" extraFields={[{ name: 'asset', label: 'Asset type' }, { name: 'return', label: 'Return or hold plan' }]} />
    </PlatformLanding>
  );
}
