import { pageMeta } from '../../components/seo';
import { LeadForm } from '../../components/LeadForm';
import { Wave4Hero } from '../../components/Wave4Hero';

export const metadata = pageMeta(
  'Find an Agent Anywhere | PRIME Partner Referral Network',
  'Tap into the PRIME Partner Referral Network. We personally vet and match you with a top-producing local agent at zero extra cost to you.',
  '/find-an-agent',
);

const steps = [
  ['1', 'Tell us where you are moving and your goals', 'Share the destination, whether you are buying, selling, or both, and your timeline.'],
  ['2', 'We vet and hand-pick a proven local partner agent', 'PRIME reviews the market and matches you with a top-producing agent who knows that area.'],
  ['3', 'Warm introduction and accountability from first call to closing', 'We introduce you personally and stay accountable while the local agent carries the work through closing.'],
];

export default function FindAnAgentPage() {
  return (
    <main className="page referral-page referral-luxury">
      <Wave4Hero
        image="/images/areas/area-london.jpg"
        imageAlt="Downtown London streetscape photographed by PRIME Media"
        kicker="PRIME Partner Referral Network"
        title="Looking for a trusted agent anywhere on the planet?"
        lede="Tap into the PRIME Partner Referral Network. Moving across Ontario, across Canada, or internationally? We personally vet and match you with a top-producing local agent at zero extra cost to you."
        primaryHref="#referral-form"
        primaryLabel="Request a partner match"
        secondaryHref="/our-team/"
        secondaryLabel="Meet the PRIME team"
      />

      <section className="partner-network-band" aria-labelledby="partner-network-heading">
        <div className="eyebrow">Global Partner Network</div>
        <h2 id="partner-network-heading">A vetted introduction, wherever you are going.</h2>
        <p>PRIME stays with the introduction while a local partner carries the search, the listing, or both. The match is personal, and it costs you nothing extra.</p>
        <ul className="partner-destinations" aria-label="Destination quick picks">
          <li><a href="#referral-form">Toronto</a></li>
          <li><a href="#referral-form">Ottawa</a></li>
          <li><a href="#referral-form">Vancouver</a></li>
          <li><a href="#referral-form">Calgary</a></li>
          <li><a href="#referral-form">Florida</a></li>
          <li><a href="#referral-form">Arizona</a></li>
        </ul>
      </section>

      <section className="referral-steps" aria-labelledby="referral-steps-heading">
        <h2 id="referral-steps-heading">How it works</h2>
        <ol>
          {steps.map(([num, title, body]) => (
            <li key={num}>
              <span>{num}</span>
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="referral-trust" aria-labelledby="referral-trust-heading">
        <h2 id="referral-trust-heading">Why use PRIME&apos;s Partner Network?</h2>
        <ul>
          <li>Every introduction is personally vetted. You are matched with a proven local agent, not a random referral list.</li>
          <li>The match costs you nothing extra. The partner agent is paid through the normal referral arrangement.</li>
          <li>PRIME stays accountable from the first call through closing, whether you are moving within Ontario, across Canada, or abroad.</li>
        </ul>
      </section>

      <section className="referral-form" id="referral-form" aria-labelledby="referral-form-heading">
        <h2 id="referral-form-heading">Request a vetted agent</h2>
        <p>Share the destination and your timing. A PRIME specialist reviews the request and follows up within one business day.</p>
        <LeadForm
          sourcePage="/find-an-agent/"
          intent="buy"
          subject="Partner referral request"
          kind="contact"
          variant="referral"
          submitLabel="Match me with a vetted agent"
          nextStep="A PRIME specialist reviews your request and follows up within one business day."
        />
      </section>
    </main>
  );
}
