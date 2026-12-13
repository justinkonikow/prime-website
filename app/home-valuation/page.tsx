import { pageMeta } from '../../components/seo';
import { ValuationForm } from '../../components/ValuationForm';
import { ReviewsBlock } from '../../components/ReviewsBlock';
import { TITLES, brandedTitle } from '../../lib/page-titles.mjs';
import { VALUE_BULLETS } from '../../lib/seller-copy.mjs';
import { JsonLd } from '../../components/JsonLd';
import { breadcrumbJsonLd } from '../../lib/structured-data.mjs';

export const metadata = pageMeta(
  TITLES.valuation || brandedTitle("What's Your Property Worth"),
  'No robot estimate. A PRIME specialist emails you a value range within one business day. Free, with no obligation.',
  '/home-valuation/',
);

export default async function ValuationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const type = typeof query.type === 'string' ? query.type : 'residential';
  const area = typeof query.area === 'string' ? query.area : '';
  const preview = query.preview === 'thanks' || query.preview === 'curious' || query.preview === 'plan' || query.preview === 'soon' || query.preview === 'contact' ? query.preview : '';
  return (
    <main className="page narrow valuation-page" data-page-template="home_valuation" data-community="" data-asset-class="seller">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Home valuation', path: '/home-valuation/' }], '/home-valuation/')} />
      <nav aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a></li>
          <li>Home valuation</li>
        </ol>
      </nav>
      <div className="eyebrow">Home valuation</div>
      <h1>What&apos;s your property really worth? Get a real answer from a local specialist.</h1>
      <p>No robot estimate. A PRIME specialist looks at your property, recent comparable sales and what&apos;s competing with it today, then emails you a value range within one business day. Free, with no obligation.</p>
      <ValuationForm initialType={type} initialArea={area} showAgreement intro={false} preview={preview} />
      <ul className="what-you-get">
        {VALUE_BULLETS.map(item => <li key={item}>{item}</li>)}
      </ul>
      <ReviewsBlock />
      <p>Prefer to speak directly? <a href="tel:+15194739992">Call 519 473 9992.</a></p>
      <p><a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
    </main>
  );
}
