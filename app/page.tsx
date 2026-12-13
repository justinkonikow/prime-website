import Link from 'next/link';
import { pageMeta } from '../components/seo';
import { HomeSearch } from '../components/HomeSearch';
import { SWO_REGIONS } from '../lib/regions.mjs';

export const metadata = pageMeta(
  'PRIME Real Estate | Southwestern Ontario',
  'Explore available properties across Southwestern Ontario, including Norfolk, Oxford and Perth counties. Search by address or area, or ask PRIME about a property you cannot find here.',
  '/',
);

const tiles = [
  ['01 · BUY', 'Search the MLS®.', 'Search active listings by location, price and property type. Connect with an agent for guidance.', 'Browse listings', '/listings', ''],
  ['02 · SELL', "What's my home worth?", 'Request a valuation and discuss your property with PRIME. Share the address to start the conversation.', 'Request a valuation', '/home-valuation', 'navy'],
  ['03 · MLS', 'Get property updates.', 'Choose your criteria and set up property updates in PRIME’s existing portal.', 'Set up listing alerts', '/sold', ''],
  ['04 · READ', 'Market Insights.', 'Read PRIME’s published articles or ask a local agent for a market update.', 'Read the brief', '/market-insights', 'deep'],
];

const assets = [
  ['Residential', 'Heritage, infill, new build, condo'],
  ['Commercial', 'Multi-use, retail, office, industrial'],
  ['Farm & Land', 'Cash crop, livestock, raw land, severance'],
  ['Recreational', 'Cottage, waterfront, seasonal, hobby'],
];

export default function HomePage() {
  const today = new Date().toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Toronto' }).toUpperCase();
  return (
    <>
      <section className="hc-hero">
        <div className="photo-slot" role="img" aria-label="Placeholder. Photo needed: a Southwestern Ontario home exterior in London or Lambton Shores.">
          <span>Placeholder · Photo needed: Southwestern Ontario home exterior</span>
        </div>
        <div className="hc-hero-grad" />
        <div className="hc-hero-content">
          <div className="hc-kicker">PRIME Real Estate Brokerage · London + SWO</div>
          <h1>Find your next home in southwestern Ontario.</h1>
          <p className="hc-lede">Explore available properties across Southwestern Ontario, including Norfolk, Oxford and Perth counties. Search by address or area, or ask PRIME about a property you cannot find here.</p>
          <HomeSearch />
        </div>
      </section>

      <section className="home-property-preview" aria-labelledby="home-property-heading">
        <div className="home-property-preview-inner">
          <div className="home-property-preview-heading">
            <div>
              <div className="eyebrow">Start exploring</div>
              <h2 id="home-property-heading">Find a property that fits.</h2>
              <p>Browse recent listings below, or search by location, price and property type.</p>
            </div>
            <Link className="home-property-primary" href="/listings">Search properties →</Link>
          </div>
          <div className="home-property-types">
            <Link href="/listings">All properties →</Link>
            <Link href="/listings?asset=residential">Residential →</Link>
            <Link href="/listings?asset=commercial">Commercial →</Link>
            <Link href="/listings?asset=farm">Farm & land →</Link>
            <Link href="/listings?asset=recreational">Recreational →</Link>
          </div>
          <div className="home-property-message" role="alert">
            <p>We could not load the latest listings. The licensed display feed is not connected on this preview. Try property search or call PRIME.</p>
          </div>
          <div className="home-property-preview-footer">
            <p>Each search displays up to 100 listings. Narrow the location or filters to explore more matches.</p>
            <Link className="home-property-primary" href="/listings">Open property search →</Link>
          </div>
        </div>
      </section>

      <section className="hc-pulse">
        <div className="hc-pulse-inner">
          <div className="hc-pulse-label">PROPERTY SEARCH · TRREB · {today}</div>
          <div className="hc-pulse-grid">
            {[
              ['Property search', 'MLS®', 'Public active listings'],
              ['Provider matches', '—', 'Active status in covered areas'],
              ['PRIME', 'Local', 'Agents across the region'],
              ['Areas to explore', String(SWO_REGIONS.length), 'Across Southwestern Ontario'],
              ['Your next move', 'Let’s talk', '519 473 9992'],
            ].map(([label, value, detail]) => (
              <div className="hc-pulse-stat" key={label}>
                <small>{label}</small>
                <strong>{value}</strong>
                <span>{detail}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hc-tiles">
        <div className="hc-tile-grid">
          {tiles.map(([kicker, title, body, cta, href, tone]) => (
            <article className={tone ? `hc-tile ${tone}` : 'hc-tile'} key={kicker}>
              <div className="kicker">{kicker}</div>
              <div className="rule" />
              <h3>{title}</h3>
              <p>{body}</p>
              <Link href={href}>{cta} →</Link>
            </article>
          ))}
        </div>
      </section>

      <section className="hc-section">
        <div className="hc-section-head">
          <div>
            <div className="hc-kicker">Just Listed · Featured</div>
            <h2 className="hc-h2">Six homes worth a walk-through.</h2>
            <div className="accent-rule" />
          </div>
          <Link className="hc-rail-link" href="/listings">All listings →</Link>
        </div>
        <p role="alert">Listings are temporarily unavailable. Please try the property search or call PRIME.</p>
      </section>

      <section className="hc-coverage">
        <div className="hc-coverage-head">
          <div>
            <div className="hc-kicker">Coverage</div>
            <h2>Local experts. Broad reach.</h2>
            <div className="accent-rule" />
          </div>
          <p>Rooted in London and serving Southwestern Ontario, including Norfolk, Oxford and Perth counties. Explore residential, commercial, farm and land, and recreational properties. Available listings depend on the connected feed; ask PRIME about properties you cannot find here.</p>
        </div>
        <div className="hc-asset-strip">
          {assets.map(([name, sub]) => <div key={name}><strong>{name}</strong><span>{sub}</span></div>)}
        </div>
        {SWO_REGIONS.map((region, index) => (
          <Link className="hc-region" key={region.id} href={region.community ? '/communities/' + region.community : '/communities'}>
            <div className="hc-region-index">{String(index + 1).padStart(2, '0')}</div>
            <div>
              <h3>{region.name} <span className="hc-region-anchor">{region.anchor}</span></h3>
              <div className="hc-towns">
                {region.towns.map((town: string, townIndex: number) => (
                  <span key={town}>{townIndex > 0 && <i>·</i>}{town}</span>
                ))}
              </div>
            </div>
            <div className="hc-region-meta">Explore this area</div>
            <div className="hc-region-arrow">→</div>
          </Link>
        ))}
        <div className="hc-coverage-foot">
          <span>Looking in another community? Ask us about local availability.</span>
          <Link href="/agents">Talk to a PRIME agent →</Link>
        </div>
      </section>

      <section className="hc-trust">
        <div className="hc-trust-grid">
          <div><strong>PRIME</strong><b>real estate brokerage</b><span>southwestern Ontario</span></div>
          <div><strong>{SWO_REGIONS.length}</strong><b>areas to explore</b><span>Across Southwestern Ontario</span></div>
          <div><strong>Local</strong><b>expert guidance</b><span>for your next move</span></div>
          <div><strong>—</strong><b>provider matches</b><span>fetched live</span></div>
        </div>
      </section>

      <section className="hc-cta">
        <div className="hc-cta-inner">
          <div>
            <div className="hc-kicker">Talk to a human</div>
            <h2>Ready when you are.</h2>
            <p>Buying, selling, or exploring your options? Tell us your area and what you need. A PRIME agent will follow up on your inquiry.</p>
          </div>
          <div className="hc-cta-actions">
            <Link className="primary" href="/home-valuation">Get my home estimate →</Link>
            <Link className="ghost" href="/agents">Match me to an agent</Link>
            <a className="phone" href="tel:+15194739992">or call 519 473 9992</a>
          </div>
        </div>
      </section>
    </>
  );
}
