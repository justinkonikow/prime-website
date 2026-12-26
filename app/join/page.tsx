import { pageMeta } from '../../components/seo';
import { LeadForm } from '../../components/LeadForm';
import { PageClose } from '../../components/PageClose';

export const metadata = pageMeta(
  'Apply to PRIME | PRIME Real Estate',
  'PRIME Real Estate is application-only. High-performing advisors, top producers, and asset-class specialists can apply to be considered.',
  '/join',
);

const pillars = [
  ['I', 'platform', 'PRIME Platform & Concierge Intake', 'Accepted partners work on a platform that takes the first call, qualifies the inquiry, and routes it to the right specialist instead of a shared inbox.'],
  ['II', 'media', 'In-House Media & Brand Engine', 'Photography, film, and brand work are produced in house, so a listing or a personal brand does not wait on an outside vendor.'],
  ['III', 'ecosystem', 'Multi-Asset-Class & Partner Ecosystem', 'Residential, commercial, farms, waterfront, and new development sit with specialists, plus a partner network when a client is leaving the region.'],
  ['IV', 'culture', 'High-Standards Culture', 'The roster stays small on purpose. Standards, preparation, and how clients are treated are part of the decision to invite someone in.'],
];

export default function JoinPage() {
  return (
    <>
      <section className="join-hero">
        <img className="join-hero-photo" src="/images/areas/area-london.jpg" alt="Downtown London streetscape photographed by PRIME Media" />
        <div className="join-hero-grad" aria-hidden="true" />
        <div className="copy">
          <div className="hc-kicker">Apply to PRIME</div>
          <h1>Apply to join PRIME.</h1>
          <div className="accent-rule" />
          <p>PRIME is built for high-performing advisors, top producers, and asset-class specialists. Joining is by application. The platform includes an in-house media engine, specialist support, and a partner network.</p>
        </div>
      </section>
      <section className="join-pillars">
        {pillars.map(([num, id, title, body]) => (
          <article id={id} key={id}>
            <div className="num">{num}</div>
            <h2>{title}</h2>
            <p>{body}</p>
          </article>
        ))}
      </section>
      <section className="join-cta" id="application">
        <div>
          <div className="hc-kicker">Application</div>
          <h2>Tell us about your practice</h2>
          <div className="accent-rule" />
          <p>Share your production, the asset class you focus on, and why this platform fits. PRIME leadership reviews every application confidentially.</p>
        </div>
        <div className="notice">
          <h3>Application</h3>
          <p>This form is a request to be considered. It is not an offer to join.</p>
          <LeadForm
            sourcePage="/join"
            intent="recruiting"
            kind="recruiting"
            subject="Application to PRIME"
            recruitingLabel="Applying to PRIME"
            submitLabel="Send application"
            nextStep="Applications are reviewed confidentially by PRIME leadership."
          />
          <p><a href="tel:+15194739992">519-473-9992</a></p>
        </div>
      </section>
      <PageClose
        title="Ready to apply?"
        body="Share the practice, the asset class, and why this platform fits. PRIME leadership reviews every application confidentially."
        primaryHref="#application"
        primaryLabel="Start the application"
        secondaryHref="/contact-us/"
        secondaryLabel="Talk to PRIME"
      />
    </>
  );
}
