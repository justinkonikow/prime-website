import { Suspense } from 'react';
import Link from 'next/link';
import { pageMeta } from '../components/seo';
import { HeroSlides } from '../components/HeroSlides';
import { HomeSearch } from '../components/HomeSearch';
import { searchActiveListings, searchActiveResidential } from '../lib/active-listings.mjs';
import { featuredMix } from '../lib/featured-listings.mjs';
import { SWO_REGIONS } from '../lib/regions.mjs';
import { MAJOR_MARKETS } from '../lib/community-markets.mjs';
import { ProofBar } from '../components/ProofBar';
import { EndorsementsShowcase } from '../components/EndorsementsShowcase';
import { MobileActionBar } from '../components/MobileActionBar';
import { ListingCard } from '../components/ListingCard';
import { CredibilityBanner } from '../components/CredibilityBanner';
import { PhotoCredit } from '../components/PhotoCredit';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'PRIME Real Estate | More than a brokerage, a real estate platform',
  'Buy, sell or invest anywhere in Southwestern Ontario and beyond with PRIME, the real estate platform with asset class specialists, local experts and partners worldwide.',
  '/',
);

const tiles = [
  ['01. Search homes', 'Search homes.', 'Open the home search and choose a city, a price, and a property type.', 'Search homes', '/listings/', ''],
  ['02. Get new listings sent to you', 'Ask PRIME to watch a search.', 'Tell the PRIME team what you want. They look with you. Prepared personally by a local PRIME advisor.', 'Ask PRIME to watch a search', '/buyers/', ''],
  ['03. Selling? Find out what your home is worth', 'Find out what your home is worth.', 'Request a home valuation and a PRIME specialist will walk you through recent comparable sales.', "What's my home worth?", '/home-valuation/', 'deep'],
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
    image: '/images/homepage/asset-residential-resale.jpg',
    alt: 'Brick resale home photographed by PRIME Media',
  },
  {
    title: 'Luxury & Estates',
    body: 'Buy or sell custom estates and premier properties, marketed with editorial reach.',
    href: '/featured-listings/',
    image: '/images/homepage/asset-luxury.jpg',
    alt: 'Estate home at twilight photographed by PRIME Media',
  },
  {
    title: 'Waterfront',
    body: 'Buy or sell Lake Huron and Lake Erie shoreline homes and cottages.',
    href: '/waterfront/',
    image: '/images/areas/area-waterfront.jpg',
    alt: 'Lake Huron shoreline at sunset photographed by PRIME Media',
  },
  {
    title: 'Recreational',
    body: 'Buy or sell waterfront retreats, cottages, and four-season escapes.',
    href: '/recreational/',
    image: '/images/areas/sellers-hero.jpg',
    alt: 'Wooded home photographed by PRIME Media',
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
  const status = 'Search active listings from brokerages across Ontario, or ask our team to look for you.';
  return (
    <>
      <section className="hc-hero">
        <HeroSlides />
        <div className="hc-hero-grad" />
        <div className="hc-hero-content">
          <div className="hc-kicker">More than an agent. More than a brokerage.</div>
          <h1>Think real estate. Think PRIME.</h1>
          <p className="hc-lede">The real estate platform for buyers, sellers, and investors across Southwestern Ontario.</p>
          <HomeSearch status={status} />
        </div>
      </section>
      <PhotoCredit src="/images/communities/poi-perth-county.jpg" />
      <CredibilityBanner />
      <section className="hero-platform" aria-label="How PRIME works">
        <ul>
          <li>Asset class specialists.</li>
          <li>Local area experts across Southwestern Ontario.</li>
          <li>PRIME partners wherever you are going.</li>
        </ul>
      </section>
      <ProofBar />
      <EndorsementsShowcase />

      <section className="asset-class" aria-labelledby="asset-class-heading">
        <div className="asset-class-inner">
          <div className="eyebrow">The PRIME platform</div>
          <h2 id="asset-class-heading">Every asset class. Dedicated specialists.</h2>
          <p className="asset-lead">Whether you are buying or selling, you get the full PRIME platform and specialists dedicated to your property class.</p>
          <div className="asset-grid">
            {assetClasses.map(item => (
              <Link className="asset-card" href={item.href} key={item.title}>
                <img className={item.title === 'New Development' ? 'asset-card-photo is-centered' : 'asset-card-photo'} src={item.image} alt={item.alt} />
                <div className="asset-card-body">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="partner-callout" aria-labelledby="partner-callout-heading">
        <div className="partner-callout-inner">
          <div>
            <div className="hc-kicker">Global Partner Network</div>
            <h2 id="partner-callout-heading">Looking for an agent anywhere on the planet?</h2>
            <p>Contact our PRIME Partner Referral Network to be matched with vetted, top-performing agents across Canada, the US, and worldwide at no extra cost to you.</p>
          </div>
          <Link className="button" href="/find-an-agent/">Find an Agent</Link>
        </div>
      </section>

      <section className="home-property-preview" aria-labelledby="home-property-heading">
        <div className="home-property-preview-inner">
          <div className="home-property-preview-heading">
            <div>
              <div className="eyebrow">Start exploring</div>
              <h2 id="home-property-heading">Find a property that fits.</h2>
              <p>Search by location, price and property type, or explore popular areas below.</p>
            </div>
            <Link className="home-property-primary" href="/listings" data-cta="primary">Search properties →</Link>
          </div>
          <section className="start-areas" aria-labelledby="start-areas-heading">
            <h2 id="start-areas-heading">Popular areas</h2>
            <p>More areas across Middlesex, Huron, Lambton, Oxford, Elgin, Perth and Chatham-Kent. <Link className="see-all" href="/communities/">See all communities →</Link></p>
            <ul>
              <li>
                <Link href="/london/">
                  <img src="/images/areas/area-london.jpg" alt="Downtown London at night photographed by PRIME Media" />
                  <strong>London & Middlesex</strong>
                </Link>
              </li>
              <li>
                <Link href="/elgin-county/">
                  <img src="/images/areas/area-port-stanley.jpg" alt="Port Stanley Main Beach photographed by PRIME Media" />
                  <strong>Elgin County</strong>
                </Link>
              </li>
              <li>
                <Link href="/lambton-shores/">
                  <img src="/images/areas/area-grand-bend.jpg" alt="Grand Bend pier at sunset photographed by PRIME Media" />
                  <strong>Lambton Shores</strong>
                </Link>
              </li>
            </ul>
          </section>
        </div>
      </section>

      <section className="hc-pulse">
        <div className="hc-pulse-inner">
          <div className="hc-pulse-grid">
            {[
              ['Property search', 'MLS®', 'Public active listings'],
              ['PRIME', 'Platform', 'Asset class specialists'],
              ['Areas to explore', String(MAJOR_MARKETS.length), 'Across Southwestern Ontario'],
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
              {href ? <Link href={href}>{cta} →</Link> : null}
            </article>
          ))}
        </div>
      </section>

      <section className="hc-section">
        <Suspense fallback={<p role="status">Loading featured PRIME listings...</p>}>
          <FeaturedHomes />
        </Suspense>
      </section>

      <section className="hc-coverage">
        <div className="hc-coverage-head">
          <div>
            <div className="hc-kicker">Coverage</div>
            <h2>Local experts. Broad reach.</h2>
            <div className="accent-rule" />
          </div>
          <p>PRIME keeps an in-house media studio, builds long-game relationships, and covers Southwestern Ontario with specialists who put people first.</p>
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
          <span>Looking somewhere else? Ask the PRIME team.</span>
        </div>
      </section>

      <section className="hc-cta">
        <div className="hc-cta-inner">
          <div>
            <div className="hc-kicker">Talk to a specialist</div>
            <h2>Talk to a specialist</h2>
            <p>Buying, selling, or exploring your options? Ask the PRIME team.</p>
          </div>
          <div className="hc-cta-actions" data-cta-group="home-close">
            <Link data-cta="primary" className="button btn btn--on-dark" href="/contact-us/">Talk to a specialist</Link>
          </div>
        </div>
      </section>
      <MobileActionBar alertsHref="/home-valuation/" primaryLabel="What's my home worth?" />
    </>
  );
}

type FeaturedCard = {
  id: string;
  address: string | null;
  listOfficeName: string;
  city: string | null;
  propertyType: string | null;
  propertySubType?: string | null;
  transactionType?: string | null;
  listPrice: number | null;
  beds: number | null;
  baths: number | null;
  photo?: string | null;
};

async function FeaturedHomes() {
  const prime = await searchActiveListings({ primeOnly: true, asset: 'all', transaction: 'all', limit: 6 }, { env: process.env });
  const primeListings = prime.live ? prime.listings.slice(0, 6) : [];
  const showingPrime = primeListings.length > 0;
  const feed = showingPrime
    ? prime
    : await searchActiveResidential({ city: 'London', asset: 'residential', transaction: 'sale' }, { env: process.env });
  const mix = featuredMix(feed.listings);
  const featured: FeaturedCard[] = showingPrime ? primeListings : (feed.live ? mix.listings : []);
  const featuredError = !prime.available && !feed.available;
  return (
    <>
      <div className="hc-section-head">
        <div>
          <div className="hc-kicker">{showingPrime ? 'PRIME Featured Listings' : 'Just Listed · Featured'}</div>
          <h2 className="hc-h2"><Link href="/featured-listings/">{showingPrime ? 'Featured listings' : 'Homes worth a walk-through.'}</Link></h2>
          <div className="accent-rule" />
        </div>
        <span className="hc-rail-link">{showingPrime ? 'Featured listings' : 'Featured homes'}</span>
      </div>
      {!showingPrime && feed.live && !feed.capped && feed.count > 0 ? (
        <p data-listing-count="true"><strong>{feed.count.toLocaleString('en-CA')}</strong> active homes in this sample.</p>
      ) : null}
      {featured.length ? (
        <div className="featured-grid listing-card-grid">
          {featured.map((listing, index) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              href={'/listings/' + listing.id + '/'}
              eager={index < 6}
            />
          ))}
        </div>
      ) : featuredError ? (
        <p role="status">Featured listings are unavailable right now.</p>
      ) : null}
      <p className="featured-links">
        <Link href="/featured-listings/">View PRIME featured listings</Link>
        <Link href="/listings/">Browse all listings</Link>
      </p>
    </>
  );
}
