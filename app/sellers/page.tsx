import { pageMeta } from '../../components/seo';
import { PlatformLanding } from '../../components/PlatformLanding';
import { ValuationForm } from '../../components/ValuationForm';
import { EndorsementsShowcase } from '../../components/EndorsementsShowcase';

export const metadata = pageMeta(
  'Sell Your Home in Southwestern Ontario | PRIME Real Estate',
  'Sell your home in Southwestern Ontario with PRIME. Learn how PRIME prepares, prices and markets your home, then request your home valuation to get started.',
  '/sellers',
);

export default function SellersPage() {
  return (
    <PlatformLanding
      image="/images/homepage/asset-residential.jpg"
      imageAlt="Neighbourhood street photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Sell Your Home in Southwestern Ontario"
      lede="More than an agent or a traditional brokerage. Sellers across every property class get the PRIME platform: the PRIME team, a wider reach, and a plan for price, presentation, and negotiation."
      actions={[
        { href: '#seller-value', label: "What's my property worth?" },
        { href: 'tel:+15194739992', label: 'Call 519 473 9992', secondary: true },
      ]}
      valueHref="#seller-value"
      path="/sellers/"
      crumb="Sellers"
      reviewSlot="sellers"
      points={[
        { title: 'Better pricing', body: 'Your price is built from the property, the class it belongs to, and the market a buyer will actually compare it with.' },
        { title: 'Better marketing', body: 'Photography, positioning, and launch are fitted to the property, whether it is a home, land, a commercial asset, or a new build.' },
        { title: 'Better negotiation', body: 'Showings, offers, and closing stay with a specialist who is accountable for the result, not a handoff.' },
      ]}
    >
      <EndorsementsShowcase />
      <section id="seller-value">
        <h2>What you get</h2>
        <ul className="what-you-get">
          <li>A pricing conversation based on the property itself.</li>
          <li>A marketing plan fitted to the class it belongs to.</li>
          <li>A specialist through showings, offers, and closing.</li>
        </ul>
        <ValuationForm initialType="residential" initialArea="Southwestern Ontario" showAgreement intro={false} sourcePage="/sellers/" />
      </section>
    </PlatformLanding>
  );
}
