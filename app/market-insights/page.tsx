import Link from 'next/link';
import { LeadForm } from '../../components/LeadForm';
import { pageMeta } from '../../components/seo';

export const metadata = pageMeta(
  'Market Insights | PRIME Real Estate',
  'A Southwestern Ontario market briefing from PRIME, with local guides and a request for a neighbourhood update.',
  '/market-insights',
);

const regions = [
  {
    title: 'London and Middlesex',
    body: 'Compare neighbourhood homes, condos, and the towns around the city before one asking price stands in for the whole market.',
    href: '/london/',
    image: '/images/areas/area-london.jpg',
    alt: 'Downtown London streetscape photographed by PRIME Media',
  },
  {
    title: 'Elgin and Lake Erie',
    body: 'Port Stanley, St. Thomas, and the Lake Erie shore each have their own season, access, and buyer pool.',
    href: '/communities/',
    image: '/images/areas/area-port-stanley.jpg',
    alt: 'Port Stanley Main Beach photographed by PRIME Media',
  },
  {
    title: 'Huron and Lake Huron',
    body: 'Grand Bend, Bayfield, and the Huron County towns need shoreline, farm, and town context in the same briefing.',
    href: '/grand-bend/',
    image: '/images/areas/area-grand-bend.jpg',
    alt: 'Grand Bend pier at sunset photographed by PRIME Media',
  },
  {
    title: 'Oxford and Perth',
    body: 'Woodstock, Tillsonburg, Stratford, and the surrounding townships are read as local markets, not as a London average.',
    href: '/communities/',
    image: '/images/communities/poi-perth-county.jpg',
    alt: 'Perth County landscape photographed by PRIME Media',
  },
];

export default function InsightsPage() {
  return (
    <main className="page market-insights-page">
      <section className="insights-hero">
        <div className="eyebrow">Market intelligence</div>
        <h1>A Southwestern Ontario market briefing.</h1>
        <p className="market-insights-lead">PRIME follows London and Middlesex, Lambton Shores, Huron County, Elgin County, and the communities between them. Use this hub for the local questions that shape a buy or a sale, then ask for a brief on the neighbourhood you care about.</p>
      </section>
      <img className="market-insights-photo" src="/images/areas/area-grand-bend.jpg" alt="Grand Bend pier at sunset photographed by PRIME Media" />

      <section className="insights-regions" aria-labelledby="insights-regions-heading">
        <h2 id="insights-regions-heading">Regional focus</h2>
        <div className="insights-region-grid">
          {regions.map(region => (
            <article key={region.title}>
              <img src={region.image} alt={region.alt} />
              <h3>{region.title}</h3>
              <p>{region.body}</p>
              <Link href={region.href}>Open the local pages</Link>
            </article>
          ))}
        </div>
      </section>

      <section className="market-widget-slot" data-market-widget="placeholder" aria-labelledby="market-widget-heading">
        <div className="eyebrow">Market trends</div>
        <h2 id="market-widget-heading">Market trends widget</h2>
        <p>This slot is reserved for the market trends widget. Until it is placed, ask for a local brief and a specialist will reply with the context for the neighbourhood you name.</p>
      </section>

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

      <section className="insights-quarterly">
        <div className="eyebrow">Quarterly briefing</div>
        <h2>Ask for the quarterly market briefing.</h2>
        <p>Tell PRIME the region and the property class. The same request form below sends the quarterly briefing ask to a specialist.</p>
        <p><a className="button" href="#market-brief">Request the quarterly briefing</a></p>
      </section>

      <div className="notice" id="market-brief">
        <h2>Request a local market brief</h2>
        <p>Tell PRIME the neighbourhood and the property class. A specialist will reply with the local context that fits your next step.</p>
        <LeadForm sourcePage="/market-insights/" intent="general" kind="market" subject="Market update request" submitLabel="Request local market brief" nextStep="A PRIME specialist reviews your request and follows up within one business day." />
        <p><a href="tel:+15194739992">Or call 519-473-9992</a></p>
      </div>
    </main>
  );
}
