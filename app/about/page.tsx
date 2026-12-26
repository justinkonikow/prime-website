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
          <p className="hc-kicker">More than an agent. More than a brokerage.</p>
          <h2>Think real estate. Think PRIME.</h2>
          <p>A real estate platform for buyers, sellers, and investors across Southwestern Ontario.</p>
        </div>
        <Founders />
      </div>
      <h2>What the platform does</h2>
      <ul>
        <li>Search current listings.</li>
        <li>See sold data with a free account.</li>
        <li>Request a home valuation.</li>
        <li>Work with specialists by asset class: homes, waterfront, farms and commercial.</li>
        <li>Talk with local area experts across Southwestern Ontario.</li>
        <li>Reach PRIME partners wherever you are going.</li>
      </ul>
      <h2>Who started PRIME</h2>
      <p>PRIME was founded by Justin Konikow and Shannon Grogan.</p>
      <EndorsementsShowcase />
      <h2>Recognition</h2>
      <p><Link href="/accreditations/">See all media, awards and recognition</Link></p>
      <ul className="recognition-row">
        {[
          ['consumer-choice-award.png', commercialAwardProof()],
          ['best-places-to-work-2021.png', 'PRIME, 2021'],
          ['twenty-under-forty.png', 'Justin, class of 2021'],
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
