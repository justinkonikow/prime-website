import { pageMeta } from '../../components/seo';
import { ValuationForm } from '../../components/ValuationForm';

export const metadata = pageMeta(
  'Home Valuation | PRIME Real Estate',
  'Ask what your home, waterfront property, farm, commercial asset, or recreational property could be worth. A PRIME specialist replies within one business day.',
  '/home-valuation/',
);

export default async function ValuationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const type = typeof query.type === 'string' ? query.type : 'residential';
  const area = typeof query.area === 'string' ? query.area : '';
  return (
    <main className="page narrow valuation-page" data-page-template="home_valuation" data-community="" data-asset-class="seller">
      <nav aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a></li>
          <li>Home valuation</li>
        </ol>
      </nav>
      <div className="eyebrow">Home valuation</div>
      <h1>What could your property sell for?</h1>
      <ValuationForm initialType={type} initialArea={area} showAgreement />
      <p>Prefer to speak directly? <a href="tel:+15194739992">Call 519 473 9992.</a></p>
      <p><a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
    </main>
  );
}
