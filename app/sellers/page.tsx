import { pageMeta } from '../../components/seo';
import { TITLES } from '../../lib/page-titles.mjs';
import { PlatformLanding } from '../../components/PlatformLanding';
import { ValuationForm } from '../../components/ValuationForm';

export const metadata = pageMeta(
  TITLES.sellers,
  'Sell a home, farm, waterfront property, or commercial asset with PRIME. Ask what your property is worth and hear back within one business day.',
  '/sellers',
);

export default function SellersPage() {
  return (
    <PlatformLanding
      image="/images/homepage/asset-residential.jpg"
      imageAlt="Neighbourhood street photographed by PRIME Media"
      eyebrow="Locally owned · Global reach"
      title="Sell with better pricing, marketing, and negotiation."
      lede="More than an agent or a traditional brokerage. Sellers across every property class get the PRIME platform: local specialists, a wider reach, and a plan for price, presentation, and negotiation."
      actions={[
        { href: '#seller-value', label: "What's my property worth?" },
        { href: '/contact/', label: 'Talk with a selling specialist', secondary: true },
      ]}
      valueHref="#seller-value"
      path="/sellers/"
      crumb="Sellers"
      points={[
        { title: 'Better pricing', body: 'Your price is built from the property, the class it belongs to, and the market a buyer will actually compare it with.' },
        { title: 'Better marketing', body: 'Photography, positioning, and launch are fitted to the property, whether it is a home, land, a commercial asset, or a new build.' },
        { title: 'Better negotiation', body: 'Showings, offers, and closing stay with a specialist who is accountable for the result, not a handoff.' },
      ]}
    >
      <section id="seller-value">
        <h2>What you get</h2>
        <ul className="what-you-get">
          <li>A pricing conversation based on the property itself.</li>
          <li>A marketing plan fitted to the class it belongs to.</li>
          <li>A specialist through showings, offers, and closing.</li>
          <li>A follow-up within one business day after you send the form.</li>
        </ul>
        <ValuationForm initialType="residential" initialArea="Southwestern Ontario" showAgreement intro={false} sourcePage="/sellers/" />
      </section>
    </PlatformLanding>
  );
}
