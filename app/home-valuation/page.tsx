import { pageMeta } from '../../components/seo';
import { ValuationForm } from '../../components/ValuationForm';
import { FormProof } from '../../components/FormProof';
import { ReviewsBlock } from '../../components/ReviewsBlock';
import { VALUE_BULLETS } from '../../lib/seller-copy.mjs';
import { JsonLd } from '../../components/JsonLd';
import { breadcrumbJsonLd } from '../../lib/structured-data.mjs';
import { valuationPreview } from '../../lib/valuation-preview.mjs';

export const metadata = pageMeta(
  'What Is My Home Worth? Home Valuation | PRIME Real Estate',
  'What is my home worth? Request a home valuation from PRIME for a house, condo, cottage, farm or commercial property across Southwestern Ontario. No obligation.',
  '/home-valuation/',
);

export default async function ValuationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const type = typeof query.type === 'string' ? query.type : 'residential';
  const area = typeof query.area === 'string' ? query.area : '';
  const address = typeof query.address === 'string' ? query.address : '';
  const preview = valuationPreview(query) as '' | 'contact' | 'thanks' | 'curious' | 'plan' | 'soon' | 'session';
  return (
    <main className="page narrow valuation-page form-page lead-page" data-page-template="home_valuation" data-community="" data-asset-class="seller">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Home valuation', path: '/home-valuation/' }], '/home-valuation/')} />
      <nav aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a></li>
          <li>Home valuation</li>
        </ol>
      </nav>
      <h1>What Is My Home Worth?</h1>
      <ValuationForm initialType={type} initialArea={area} initialAddress={address} showAgreement intro={false} preview={preview} bullets={VALUE_BULLETS} leadIn="Not an automated estimate. A PRIME specialist looks at your property, recent comparable sales and what is competing with it today. Free, with no obligation." />
      <FormProof />
      <ReviewsBlock />
      <p className="contact-reach"><a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
    </main>
  );
}
