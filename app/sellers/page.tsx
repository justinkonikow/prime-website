import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { PlatformLanding } from '../../components/PlatformLanding';
import { ValuationForm } from '../../components/ValuationForm';
import { EndorsementsShowcase } from '../../components/EndorsementsShowcase';
import { SellerMediaShowcase } from '../../components/SellerMediaShowcase';
import { WEBSITE_PHONE_DISPLAY, WEBSITE_PHONE_TEL } from '../../lib/site-config';

export const metadata = pageMeta(
  'Sell Your Home in Southwestern Ontario | PRIME Real Estate',
  'Sell your home in Southwestern Ontario with PRIME. Learn how PRIME prepares, prices and markets your home, then request your home valuation to get started.',
  '/sellers',
);

export default function SellersPage() {
  return (
    <PlatformLanding
      image="/images/areas/sellers-hero.jpg"
      imageAlt="Architectural home photographed by PRIME Media"
      eyebrow="The PRIME platform"
      title="Sell Your Home in Southwestern Ontario"
      lede="Find out what your home is worth, then see the pricing, media, and negotiation plan that puts it in front of the right buyers."
      actions={[
        { href: '#seller-value', label: "What's my home worth?" },
        { href: 'tel:' + WEBSITE_PHONE_TEL, label: 'Call ' + WEBSITE_PHONE_DISPLAY, secondary: true },
      ]}
      valueHref="#seller-value"
      path="/sellers/"
      crumb="Sellers"
      reviewSlot="sellers"
      heroClassName="is-sellers"
      proof="In-house film and photography, pricing built from the property, and distribution aimed at the buyers for that home."
      lead={(
        <section id="seller-value" className="seller-value-lead">
          <p className="seller-coverage">Serving sellers across London, Middlesex, Elgin, Oxford, Perth, Huron, Lambton Shores, and Southwestern Ontario.</p>
          <ValuationForm initialType="residential" initialArea="Southwestern Ontario" showAgreement intro={false} sourcePage="/sellers/" typePicker="select" />
          <h2>What you get</h2>
          <ul className="what-you-get">
            <li>A pricing conversation based on the property itself.</li>
            <li>A marketing plan fitted to the class it belongs to.</li>
            <li>A specialist through showings, offers, and closing.</li>
          </ul>
        </section>
      )}
      points={[
        { title: 'Better pricing', body: 'Your price is built from the property, the class it belongs to, and the market a buyer will actually compare it with.' },
        { title: 'Better marketing', body: 'Photography, positioning, and launch are fitted to the property, whether it is a home, land, a commercial asset, or a new build.' },
        { title: 'Better negotiation', body: 'Showings, offers, and closing stay with a specialist who is accountable for the result, not a handoff.' },
      ]}
    >
      <SellerMediaShowcase />
      <EndorsementsShowcase />
      <p className="relocation-link"><Link href="/find-an-agent/">Moving outside our region? Tap into the PRIME Partner Referral Network -&gt;</Link></p>
    </PlatformLanding>
  );
}
