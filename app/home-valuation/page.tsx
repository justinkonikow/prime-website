import { pageMeta } from '../../components/seo';
import { ValuationForm } from '../../components/ValuationForm';

export const metadata = pageMeta(
  'Home Valuation | PRIME Real Estate',
  'A PRIME specialist prepares your value within one business day.',
  '/home-valuation/',
);

export default function ValuationPage() {
  return (
    <main className="page narrow" data-page-template="home_valuation" data-community="" data-asset-class="seller">
      <nav aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a></li>
          <li>Home valuation</li>
        </ol>
      </nav>
      <div className="eyebrow">Home valuation</div>
      <h1>What could your property sell for?</h1>
      <ValuationForm />
      <p>Prefer to speak directly? <a href="tel:+15194739992">Call 519 473 9992.</a></p>
      <p><a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
    </main>
  );
}
