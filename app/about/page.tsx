import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { Founders } from '../../components/Founders';
import { EndorsementsShowcase } from '../../components/EndorsementsShowcase';
import { ReviewsBlock } from '../../components/ReviewsBlock';
import { commercialAwardProof } from '../../lib/seller-copy.mjs';
import { credibilityLogo } from '../../lib/credibility.mjs';
import { quotesFor } from '../../lib/review-quotes.mjs';

export const metadata = pageMeta(
  'About PRIME | PRIME Real Estate',
  'Think real estate. Think PRIME. A real estate platform for buyers, sellers and investors across Southwestern Ontario.',
  '/about',
);

export default function AboutPage() {
  return (
    <main className="page">
      <div className="about-intro">
        <div>
          <p className="hc-kicker">More than an agent. More than a brokerage.</p>
          <h1>Think real estate. Think PRIME.</h1>
          <p>More than an agent, more than a brokerage: a real estate platform that puts the power back in the hands of buyers, sellers and investors and walks them through every step.</p>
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
          ['mcgillivray-trusted.png', 'Justin and Shannon'],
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
      <h2>Next steps</h2>
      <p>
        <Link className="button" href="/listings/">Search homes</Link>
        {' '}
        <Link className="button" href="/home-valuation/">Get a home value</Link>
        {' '}
        <Link className="button secondary" href="/contact-us/">Talk to a specialist</Link>
      </p>
    </main>
  );
}
