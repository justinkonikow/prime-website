import { pageMeta } from '../../components/seo';
import { ValuationForm } from '../../components/ValuationForm';
import { FormProof } from '../../components/FormProof';
import { JsonLd } from '../../components/JsonLd';
import { breadcrumbJsonLd } from '../../lib/structured-data.mjs';
import { valuationPreview } from '../../lib/valuation-preview.mjs';
import { SellerMediaShowcase } from '../../components/SellerMediaShowcase';

export const metadata = pageMeta(
  'What Is My Home Worth? Home Valuation | PRIME Real Estate',
  'What is my home worth? Request a home valuation from PRIME for a house, condo, cottage, farm or commercial property across Southwestern Ontario. No obligation.',
  '/home-valuation/',
);

const benefits = [
  ['A local specialist reviews the home', 'The range is prepared from the property, recent comparable sales, and what is competing with it today.'],
  ['You choose the next step', 'Ask for a call if you want the full picture. There is no obligation to list.'],
  ['The request stays with PRIME', 'A PRIME specialist follows up with the value range. Your information is not sold.'],
];

export default async function ValuationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const type = typeof query.type === 'string' ? query.type : 'residential';
  const area = typeof query.area === 'string' ? query.area : '';
  const address = typeof query.address === 'string' ? query.address : '';
  const preview = valuationPreview(query) as '' | 'contact' | 'thanks' | 'curious' | 'plan' | 'soon' | 'session';
  return (
    <main className="page valuation-page form-page lead-page valuation-luxury" data-page-template="home_valuation" data-community="" data-asset-class="seller">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Home valuation', path: '/home-valuation/' }], '/home-valuation/')} />
      <section className="valuation-hero" aria-labelledby="valuation-heading">
        <img src="/images/areas/area-london.jpg" alt="Downtown London streetscape photographed by PRIME Media" />
        <div className="valuation-hero-copy">
          <nav aria-label="Breadcrumb">
            <ol>
              <li><a href="/">Home</a><span className="crumb-sep" aria-hidden="true"> / </span></li>
              <li>Home valuation</li>
            </ol>
          </nav>
          <p className="eyebrow">Seller valuation</p>
          <h1 id="valuation-heading">What Is My Home Worth?</h1>
          <p className="valuation-lede">Every valuation is reviewed by a local PRIME specialist.</p>
          <p className="valuation-lede">Free, with no obligation.</p>
          <p className="valuation-hero-actions"><a className="button" href="#valuation-form">Start the valuation</a></p>
        </div>
      </section>
      <div className="valuation-columns" id="valuation-form">
        <div className="valuation-main">
          <ValuationForm initialType={type} initialArea={area} initialAddress={address} showAgreement intro={false} preview={preview} />
        </div>
        <aside className="valuation-proof">
          <h2>What happens next</h2>
          <p>A PRIME specialist reviews the property, recent comparable sales, and what is competing with it today.</p>
          <ul>
            <li>{preview ? 'Your range arrives by email from a PRIME specialist.' : 'A PRIME local specialist is reviewing your home now and will reach out shortly with your value range.'}</li>
            <li>You can ask for a call if you want the full picture.</li>
            <li>There is no obligation to list.</li>
          </ul>
          <FormProof />
        </aside>
      </div>
      <section className="valuation-benefits" aria-labelledby="valuation-benefits-heading">
        <h2 id="valuation-benefits-heading">What you receive</h2>
        <div className="valuation-benefit-grid">
          {benefits.map(([title, body]) => (
            <article key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <SellerMediaShowcase />
    </main>
  );
}
