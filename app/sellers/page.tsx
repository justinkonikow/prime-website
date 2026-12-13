import { pageMeta } from '../../components/seo';
import { PlatformLanding } from '../../components/PlatformLanding';

export const metadata = pageMeta(
  'Sell with PRIME | PRIME Real Estate',
  'Sell across every property class with PRIME: better pricing, better marketing, better negotiation, and specialists who know your property.',
  '/sellers',
);

export default function SellersPage() {
  return (
    <PlatformLanding
      image="/images/homepage/hero-glendon-twilight.jpg"
      imageAlt="Twilight exterior of a PRIME Media property photograph"
      eyebrow="Locally owned · Global reach"
      title="Sell with better pricing, marketing, and negotiation."
      lede="More than an agent or a traditional brokerage. Sellers across every property class get the PRIME platform: local specialists, a wider reach, and a plan for price, presentation, and negotiation."
      actions={[
        { href: '/home-valuation/', label: 'Request a valuation' },
        { href: '/contact/', label: 'Talk with a selling specialist', secondary: true },
      ]}
      points={[
        { title: 'Better pricing', body: 'Your price is built from the property, the class it belongs to, and the market a buyer will actually compare it with.' },
        { title: 'Better marketing', body: 'Photography, positioning, and launch are fitted to the property, whether it is a home, land, a commercial asset, or a new build.' },
        { title: 'Better negotiation', body: 'Showings, offers, and closing stay with a specialist who is accountable for the result, not a handoff.' },
      ]}
    >
      <p className="asset-lead">An inquiry does not create a representation agreement. Share the property and what you want to do next, and a PRIME specialist follows up.</p>
    </PlatformLanding>
  );
}
