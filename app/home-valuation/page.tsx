import { pageMeta } from '../../components/seo';
import { analyticsEnabled } from '../../lib/seo-catalog.mjs';

export const metadata = pageMeta(
  'Home Valuation | PRIME Real Estate',
  'A PRIME agent will review your property and local comparables. Your address alone cannot produce a reliable appraisal.',
  '/home-valuation/',
);

export default async function ValuationPage({ searchParams }: { searchParams: Promise<{ submitted?: string; error?: string }> }) {
  const query = await searchParams;
  const sent = query.submitted === '1';
  const failed = query.error === '1';
  return (
    <main className="page narrow" data-page-template="home_valuation" data-community="" data-asset-class="residential">
      <nav aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a></li>
          <li>Home valuation</li>
        </ol>
      </nav>
      <div className="eyebrow">Home valuation</div>
      <h1>What could your property sell for?</h1>
      <p>A PRIME agent will review your property and local comparables. Your address alone cannot produce a reliable appraisal.</p>
      {sent ? <p className="notice" role="status">Your valuation request was received. A PRIME agent will follow up.</p> : null}
      {failed ? <p className="notice" role="alert">The request was not saved. Call 519 473 9992 or email info@primebrokerage.ca.</p> : null}
      <form className="inquiry-form" action="/api/leads/form/" method="post">
        <input type="hidden" name="intent" value="sell" />
        <input type="hidden" name="kind" value="walkthrough" />
        <input type="hidden" name="subject" value="Valuation request" />
        <input type="hidden" name="sourcePage" value="/home-valuation/" />
        <label className="field"><span>Name</span><input name="name" required autoComplete="name" maxLength={160} /></label>
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
        <label className="field"><span>Phone (optional)</span><input name="phone" autoComplete="tel" maxLength={40} /></label>
        <label className="field"><span>City</span><input name="city" autoComplete="address-level2" maxLength={120} /></label>
        <label className="field"><span>Property address</span><input name="propertyAddress" autoComplete="street-address" /></label>
        <label className="field"><span>Message</span><textarea name="message" rows={5} maxLength={4000} /></label>
        <label className="check">
          <input name="consent" type="checkbox" value="yes" required />
          <span>I agree to be contacted about this inquiry. PRIME will store it in Follow Up Boss and email info@primebrokerage.ca.</span>
        </label>
        <button type="submit">Request a valuation</button>
      </form>
      <p>Prefer to speak directly? <a href="tel:+15194739992">Call 519 473 9992.</a></p>
      <p><a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
      {sent && analyticsEnabled() ? (
        <script dangerouslySetInnerHTML={{ __html: "window.dataLayer=window.dataLayer||[];window.dataLayer.push({event:'generate_lead',form_name:'home_valuation',page_template:'home_valuation',community:'',asset_class:'residential'});" }} />
      ) : null}
    </main>
  );
}
