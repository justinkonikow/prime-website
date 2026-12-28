import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { BuyerPrep } from '../../components/BuyerPrep';
import { HomeSearch } from '../../components/HomeSearch';

export const metadata = pageMeta(
  'Buying a Home in Southwestern Ontario | PRIME Real Estate',
  'Search homes for sale across Southwestern Ontario, then open a free account when you want sold prices.',
  '/buyers',
);

const roadmap = [
  ['1', 'Search the market', 'Start with a city, a neighbourhood, or a map, then open the homes that fit.'],
  ['2', 'Compare the short list', 'Look at photos, price, and the listing brokerage before you book a showing.'],
  ['3', 'Tour with a specialist', 'A PRIME specialist helps you read the property, the street, and the offer questions.'],
  ['4', 'Offer and close', 'The same team stays with the offer, the conditions, and the closing plan.'],
];

export default function BuyersPage() {
  return (
    <main className="page form-page buyers-page buyers-hub">
      <section className="buyers-hero-band">
        <div className="eyebrow">Buyers</div>
        <h1>Find your next home across Southwestern Ontario.</h1>
        <p>Search active listings from brokerages across Ontario on the list or map. Create a free account anytime to compare sold prices, or ask a PRIME specialist to watch your search for you.</p>
        <HomeSearch status="" showValue={false} />
      </section>
      <img className="buyers-hero" src="/images/areas/area-london.jpg" alt="Downtown London streetscape photographed by PRIME Media" />

      <section className="buyer-advantage" aria-labelledby="buyer-advantage-heading">
        <div className="eyebrow">Buyer advantage</div>
        <h2 id="buyer-advantage-heading">Search first. Negotiate with the full picture.</h2>
        <div className="buyer-advantage-grid">
          <article>
            <h3>Instant search</h3>
            <p>Open active listings on the list or the map, then narrow by city, price, and property type.</p>
          </article>
          <article>
            <h3>Off-market watch</h3>
            <p>If the right home is not listed yet, ask PRIME to watch the search and follow up personally.</p>
          </article>
          <article>
            <h3>Negotiation support</h3>
            <p>A specialist helps you read the property, the competing homes, and the offer questions before you write.</p>
          </article>
        </div>
      </section>

      <section className="buyer-roadmap" aria-labelledby="buyer-roadmap-heading">
        <div className="eyebrow">Buyer roadmap</div>
        <h2 id="buyer-roadmap-heading">How a PRIME search works</h2>
        <ol>
          {roadmap.map(([num, title, body]) => (
            <li key={num}>
              <span>{num}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="buyer-quick-links" aria-labelledby="buyer-links-heading">
        <h2 id="buyer-links-heading">Start where the search is clearest</h2>
        <div className="buyer-link-grid">
          <Link href="/listings/?view=map">
            <strong>Map Search</strong>
            <span>See active homes on the map and the list together.</span>
          </Link>
          <Link href="/sold/">
            <strong>Sold Data</strong>
            <span>Create a free account when you want recently sold prices.</span>
          </Link>
          <Link href="/alerts/">
            <strong>Off-Market Watch</strong>
            <span>Ask PRIME to watch a search. A specialist emails you personally.</span>
          </Link>
        </div>
      </section>

      <BuyerPrep />

      <section className="buyer-power" aria-labelledby="buyer-power-heading">
        <div>
          <div className="eyebrow">Buying power</div>
          <h2 id="buyer-power-heading">Know the payment before you tour.</h2>
          <p>Buying power starts with the payment you can carry, the down payment, and the homes that fit both. A PRIME specialist can walk through those numbers before you spend a weekend on showings.</p>
        </div>
        <Link className="button" href="/contact-us/">Talk through buying power</Link>
      </section>

      <section className="buyer-consult" aria-labelledby="buyer-consult-heading">
        <div>
          <div className="eyebrow">Consultation</div>
          <h2 id="buyer-consult-heading">Talk through the search before you tour.</h2>
          <p>Bring the cities, the payment, and the homes you have already saved. A PRIME specialist will map the next showings with you.</p>
        </div>
        <Link className="button" href="/contact-us/">Book a buyer consultation</Link>
      </section>
      <p>
        <Link className="button" href="/account/?intent=sold">Create free account</Link>
        {' '}
        <Link className="button secondary" href="/account/?mode=signin">Log in</Link>
      </p>
      <p><Link href="/communities/">Browse communities</Link> · <Link href="/home-valuation/">What&apos;s my home worth?</Link></p>
      <p className="relocation-link"><Link href="/find-an-agent/">Moving outside our region? Tap into the PRIME Partner Referral Network -&gt;</Link></p>
      <p className="what-next">A PRIME specialist reviews your request and follows up within one business day.</p>
    </main>
  );
}
