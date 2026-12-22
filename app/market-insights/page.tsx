import Link from 'next/link';
import { LeadForm } from '../../components/LeadForm';
import { pageMeta } from '../../components/seo';

export const metadata = pageMeta(
  'Market Insights | PRIME Real Estate',
  'A Southwestern Ontario market briefing from PRIME, with local guides and a request for a neighbourhood update.',
  '/market-insights',
);

export default function InsightsPage() {
  return (
    <main className="page market-insights-page">
      <div className="eyebrow">Market insights</div>
      <h1>A Southwestern Ontario market briefing.</h1>
      <p className="market-insights-lead">PRIME follows London and Middlesex, Lambton Shores, Huron County, Elgin County, and the communities between them. Use this hub for the local questions that shape a buy or a sale, then ask for a brief on the neighbourhood you care about.</p>
      <img className="market-insights-photo" src="/images/areas/area-grand-bend.jpg" alt="Grand Bend pier at sunset photographed by PRIME Media" />

      <section>
        <h2>What to watch across the region</h2>
        <p>Southwestern Ontario does not move as one market. A London neighbourhood, a Lake Huron cottage road, and a Huron County farm can each have a different buyer pool, a different season, and a different set of property questions. A useful briefing starts with the place, the property class, and the timing you actually have.</p>
        <ul>
          <li>London and Middlesex: compare neighbourhood homes, condos, and the towns around the city before you treat one asking price as the whole market.</li>
          <li>Lake Huron and Lake Erie shores: access, season, and shoreline rules belong in the first conversation, alongside the view.</li>
          <li>Farms and rural land: soils, buildings, access, and how the property is used matter as much as acreage.</li>
          <li>Commercial property: the business use, the lease or income, and the site constraints come before a generic price comparison.</li>
        </ul>
      </section>

      <section>
        <h2>Guides worth reading first</h2>
        <p>Start with a community page, then read a PRIME guide that matches the decision in front of you.</p>
        <ul className="platform-links">
          <li><Link href="/communities/">Browse major markets</Link></li>
          <li><Link href="/blog/tips-for-first-time-homebuyers/">First-home planning checklist</Link></li>
          <li><Link href="/blog/signs-that-now-is-the-time-to-sell-your-home/">Thinking about selling</Link></li>
          <li><Link href="/blog/">All PRIME articles</Link></li>
        </ul>
      </section>

      <div className="notice">
        <h2>Request a local market brief</h2>
        <p>Tell PRIME the neighbourhood and the property class. A specialist will reply with the local context that fits your next step.</p>
        <LeadForm sourcePage="/market-insights/" intent="general" kind="market" subject="Market update request" submitLabel="Request local market brief" nextStep="A PRIME specialist reviews your request and follows up within one business day." />
        <p><a href="tel:+15194739992">Or call 519-473-9992</a></p>
      </div>
    </main>
  );
}
