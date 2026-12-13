import { Suspense } from 'react';
import Link from 'next/link';
import { pageMeta } from '../components/seo';
import { HeroSlides } from '../components/HeroSlides';
import { HomeSearch } from '../components/HomeSearch';
import { searchActiveResidential } from '../lib/active-listings.mjs';
import { featuredMix } from '../lib/featured-listings.mjs';
import { SWO_REGIONS } from '../lib/regions.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../lib/vow-policy.mjs';
import { ProofBar } from '../components/ProofBar';
import { ReviewsBlock } from '../components/ReviewsBlock';

export const dynamic = 'force-dynamic';

function PropTxNotices() {
  return (
    <div className="fine-print">
      <p>{VOW_RELIABLE_NOTICE}</p>
      <p>{VOW_BONA_FIDE_NOTICE}</p>
      <p>{VOW_NOT_FULL_ACCESS_NOTICE}</p>
      <p>{VOW_COPYRIGHT_NOTICE}</p>
    </div>
  );
}

export const metadata = pageMeta(
  'PRIME Real Estate | Southwestern Ontario',
  'Homes, waterfront, farms, commercial and recreational property across London, Huron County and the Lake Huron shore. PRIME is locally owned.',
  '/',
);

const tiles = [
  ['01 · BUY', 'Search homes.', 'Search active residential listings by location, price and property type. This is not full MLS® access.', 'Browse listings', '/listings', ''],
  ['02 · SELL', "What's my home worth?", 'Request a valuation and discuss your property with PRIME. Share the address to start the conversation.', 'Request a valuation', '/home-valuation', 'navy'],
  ['03 · MLS', 'Ask PRIME to watch a search.', 'Tell the PRIME team what you are looking for. A specialist follows up. This is not an automated alert, and it is not full MLS® access.', 'Ask PRIME to watch this', '/alerts', ''],
  ['04 · READ', 'Market Insights.', 'Read PRIME’s published articles or ask a local agent for a market update.', 'Read the brief', '/market-insights', 'deep'],
];

const assets = [
  ['Residential', 'Heritage, infill, new build, condo'],
  ['Commercial', 'Multi-use, retail, office, industrial'],
  ['Farm & Land', 'Cash crop, livestock, raw land, severance'],
  ['Recreational', 'Cottage, waterfront, seasonal, hobby'],
];

const assetClasses = [
  {
    title: 'Residential',
    body: 'Buy or sell neighbourhood homes and resale properties across Southwestern Ontario.',
    href: '/listings/',
    image: '/images/homepage/asset-residential.jpg',
    alt: 'Neighbourhood home exterior photographed by PRIME Media',
  },
  {
    title: 'Luxury',
    body: 'Buy or sell custom estates and premier properties, marketed with editorial reach.',
    href: '/listings/',
    image: '/images/homepage/asset-luxury.jpg',
    alt: 'Estate home at twilight photographed by PRIME Media',
  },
  {
    title: 'Recreational',
    body: 'Buy or sell waterfront retreats, cottages, and four-season escapes.',
    href: '/recreational/',
    image: '/images/homepage/asset-recreational.jpg',
    alt: 'Waterfront property at dusk photographed by PRIME Media',
  },
  {
    title: 'Farms & Land',
    body: 'Buy or sell agricultural acreage, rural estates, and working farmland.',
    href: '/farms/',
    image: '/images/homepage/asset-farms.jpg',
    alt: 'Aerial view of rural acreage photographed by PRIME Media',
  },
  {
    title: 'Commercial & Investments',
    body: 'Buy, sell, or invest in retail, industrial, multi-family, and income-producing assets.',
    href: '/commercial/',
    image: '/images/homepage/asset-commercial.jpg',
    alt: 'Commercial property photographed by PRIME Media',
  },
  {
    title: 'New Development',
    body: 'Buy a new build, or sell and launch subdivisions and condo developments.',
    href: '/new-development/',
    image: '/images/homepage/asset-new-development.jpg',
    alt: 'New-build model home photographed by PRIME Media',
  },
];

export default function HomePage() {
  const status = 'Search by address or area, or ask the PRIME team to look with you. This is not full MLS® access.';
  return (
    <>
      <section className="hc-hero">
        <HeroSlides />
        <div className="hc-hero-grad" />
        <div className="hc-hero-content">
          <div className="hc-kicker">Locally owned · Global reach</div>
          <h1>Your property. Your plan. Local people with global reach.</h1>
          <p className="hc-lede">Homes, waterfront, farms, commercial and recreational property across London, Huron County and the Lake Huron shore. PRIME is locally owned, with an in-house media team and specialists for every kind of property. Better pricing · Better marketing · Better negotiation · Better results.</p>
          <HomeSearch status={status} />
        </div>
      </section>
      <ProofBar />
      <ReviewsBlock />

      <section className="asset-class" aria-labelledby="asset-class-heading">
        <div className="asset-class-inner">
          <div className="eyebrow">The PRIME platform</div>
          <h2 id="asset-class-heading">Every asset class. Dedicated specialists.</h2>
          <p className="asset-lead">Whether you're buying or selling, you get more than an agent — you get the full PRIME platform and specialists who know your property class cold.</p>
          <div className="asset-grid">
            {assetClasses.map(item => (
              <Link className="asset-card" href={item.href} key={item.title}>
                <img src={item.image} alt={item.alt} />
                <div className="asset-card-body">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </Link>
            ))}
          </div>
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
            <Link href="/commercial/">Commercial →</Link>
            <Link href="/farms/">Farm & land →</Link>
            <Link href="/waterfront/">Recreational →</Link>
          </div>
          <section className="start-areas" aria-labelledby="start-areas-heading">
            <h2 id="start-areas-heading">Areas to start with</h2>
            <ul>
              <li>
                <Link href="/areas/byron/">
                  <img src="/images/homepage/asset-luxury.jpg" alt="Estate home photographed by PRIME Media" />
                  <strong>Byron</strong>
                </Link>
              </li>
              <li>
                <Link href="/areas/lake-huron-waterfront/">
                  <img src="/images/homepage/asset-recreational.jpg" alt="Waterfront property at dusk photographed by PRIME Media" />
                  <strong>Lake Huron shore</strong>
                </Link>
              </li>
              <li>
                <Link href="/areas/huron-county-farms/">
                  <img src="/images/homepage/asset-farms.jpg" alt="Aerial view of rural acreage photographed by PRIME Media" />
                  <strong>Huron County farms</strong>
                </Link>
              </li>
            </ul>
          </section>
          <div className="home-property-preview-footer">
            <p>Each search displays up to 100 listings. Narrow the location or filters to explore more matches.</p>
            <Link className="home-property-primary" href="/listings">Open property search →</Link>
          </div>
        </div>
      </section>

      <section className="hc-pulse">
        <div className="hc-pulse-inner">
          <div className="hc-pulse-grid">
            {[
              ['Property search', 'MLS®', 'Public active listings'],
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
            <h2 className="hc-h2">Homes worth a walk-through.</h2>
            <div className="accent-rule" />
          </div>
          <Link className="hc-rail-link" href="/listings">All listings →</Link>
        </div>
        <details className="home-fold">
          <summary>Show featured London homes</summary>
          <div className="home-fold-body">
            <Suspense fallback={<p role="status">London homes will appear here when the search returns them.</p>}>
              <FeaturedHomes />
            </Suspense>
          </div>
        </details>
        <PropTxNotices />
      </section>

      <section className="hc-coverage">
        <div className="hc-coverage-head">
          <div>
            <div className="hc-kicker">Coverage</div>
            <h2>Local experts. Broad reach.</h2>
            <div className="accent-rule" />
          </div>
          <p>Rooted in London and serving Southwestern Ontario, including Norfolk, Oxford and Perth counties. Explore residential, commercial, farm and land, and recreational properties. Ask the PRIME team about a property you cannot find here.</p>
        </div>
        <details className="home-fold">
          <summary>Explore areas in Southwestern Ontario</summary>
          <div className="home-fold-body">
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
          </div>
        </details>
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

async function FeaturedHomes() {
  const feed = await searchActiveResidential({ city: 'London', asset: 'residential', transaction: 'sale' }, { env: process.env });
  const mix = featuredMix(feed.listings);
  const featured = feed.live ? mix.listings : [];
  return (
    <>
      {feed.live && !feed.capped && feed.count > 0 ? (
        <p><strong>{feed.count.toLocaleString('en-CA')}</strong> active homes in London.</p>
      ) : null}
      {featured.length ? (
        <div>
          {featured.map((listing: { id: string; address: string | null; listOfficeName: string; city: string | null; propertyType: string | null }) => (
            <article key={listing.id} className="sold-card" data-listing-card="true">
              <div>
                <p>{listing.address || 'Address withheld by the seller'}</p>
                <p>Listing brokerage: {listing.listOfficeName}</p>
                <p>{[listing.city, listing.propertyType].filter(Boolean).join(' · ')}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p role="status">London homes will appear here when the search returns them.</p>
      )}
    </>
  );
}
