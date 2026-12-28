import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { Founders } from '../../components/Founders';
import { EndorsementsShowcase } from '../../components/EndorsementsShowcase';
import { ReviewsBlock } from '../../components/ReviewsBlock';
import { commercialAwardProof } from '../../lib/seller-copy.mjs';
import { credibilityLogo } from '../../lib/credibility.mjs';
import { quotesFor } from '../../lib/review-quotes.mjs';
import { Wave4Hero } from '../../components/Wave4Hero';
import { PageClose } from '../../components/PageClose';

export const metadata = pageMeta(
  'About PRIME | PRIME Real Estate',
  'Think real estate. Think PRIME. A real estate platform for buyers, sellers and investors across Southwestern Ontario.',
  '/about',
);

export default function AboutPage() {
  return (
    <main className="about-page">
      <Wave4Hero
        image="/images/areas/area-london.jpg"
        imageAlt="Downtown London streetscape photographed by PRIME Media"
        kicker="More than an agent. More than a brokerage."
        title="Think real estate. Think PRIME."
        lede="A real estate platform for buyers, sellers, and investors across Southwestern Ontario."
        primaryHref="/contact-us/"
        primaryLabel="Talk to a specialist"
        secondaryHref="/home-valuation/"
        secondaryLabel="What's my home worth?"
      />
      <div className="page">
      <div className="about-intro">
        <div>
          <p className="hc-kicker">The brokerage</p>
          <h2>A platform built around the client outcome.</h2>
          <p>PRIME helps buyers search with a specialist, helps sellers price and present the property, and keeps the same team with the negotiation through closing.</p>
          <p>PRIME was founded by Justin Konikow and Shannon Grogan.</p>
        </div>
        <Founders />
      </div>
      <section className="about-benefits" aria-labelledby="about-benefits-heading">
        <h2 id="about-benefits-heading">What clients get</h2>
        <div className="about-benefit-grid">
          <article>
            <h3>Search and sold context</h3>
            <p>Search current listings, then open a free account when you want sold prices for a buying or selling decision.</p>
          </article>
          <article>
            <h3>Asset class specialists</h3>
            <p>Homes, waterfront, farms, commercial property, and new development each get a specialist who knows that class.</p>
          </article>
          <article>
            <h3>Local market coverage</h3>
            <p>Local area experts cover Southwestern Ontario, from London and Middlesex to the Lake Huron and Lake Erie towns.</p>
          </article>
          <article>
            <h3>Partner referrals</h3>
            <p>If you are moving outside the region, the PRIME Partner Referral Network can match you with a vetted agent at no extra cost.</p>
          </article>
        </div>
      </section>
      <p className="about-partner"><Link href="/find-an-agent/">Find a partner agent</Link> · <Link href="/our-team/">Meet the team</Link> · <Link href="/contact-us/">Contact the London office</Link></p>
      <EndorsementsShowcase />
      <h2>Recognition</h2>
      <p>These credentials are a client standard for preparation, pricing, and presentation. <Link href="/accreditations/">See all media, awards and recognition</Link></p>
      <ul className="recognition-row">
        {[
          ['consumer-choice-award.png', commercialAwardProof()],
          ['best-places-to-work-2021.png', 'PRIME, 2021'],
          ['twenty-under-forty.png', 'Twenty Under Forty, 2021'],
          ['a-and-e.svg', 'Lakefront Luxury'],
        ].map(([file, caption]) => {
          const logo = credibilityLogo(file);
          return (
            <li key={file}>
              <img src={'/shared/assets/credibility/' + file} alt={logo?.alt || ''} className={logo?.dark ? 'credibility-dark-ink' : undefined} />
              <span>{caption}</span>
            </li>
          );
        })}
      </ul>
      <ReviewsBlock quotes={quotesFor('about')} />
      <PageClose
        title="Ready for the next conversation?"
        body="Buyers can search current listings. Sellers can ask what the home could be worth. Either path starts with a specialist."
        primaryHref="/listings/"
        primaryLabel="Search homes"
        secondaryHref="/contact-us/"
        secondaryLabel="Talk to a specialist"
      />
      </div>
    </main>
  );
}
