import { pageMeta } from '../../components/seo';
import { LeadForm } from '../../components/LeadForm';

export const metadata = pageMeta(
  'Join PRIME | PRIME Real Estate',
  'A brokerage built on compensation, cloud tools and community. Talk with PRIME about joining the team.',
  '/join',
);

const pillars = [
  ['I', 'Compensation', 'Discuss the current commission structure, fees and support with PRIME. Request the applicable terms for your review.'],
  ['II', 'Cloud', 'Explore the systems and tools available to support your business, including customer relationship management and property marketing.'],
  ['III', 'Community', 'Meet the team and discuss how PRIME supports collaboration, learning and day-to-day client service.'],
];

export default function JoinPage() {
  return (
    <>
      <section className="join-hero">
        <div className="photo-slot" role="img" aria-label="Placeholder. Photo needed: a London street or the PRIME office interior.">
          <span>Placeholder · Photo needed: London street or PRIME office</span>
        </div>
        <div className="copy">
          <div className="hc-kicker">About PRIME · Why we exist</div>
          <h1>A brokerage built on three things.</h1>
          <div className="accent-rule" />
        </div>
      </section>
      <section className="join-pillars">
        {pillars.map(([num, title, body]) => (
          <article id={title.toLowerCase()} key={num}>
            <div className="num">{num}</div>
            <h2>{title}</h2>
            <p>{body}</p>
          </article>
        ))}
      </section>
      <section className="join-cta">
        <div>
          <div className="hc-kicker">Join PRIME</div>
          <h2>Thinking about a switch?</h2>
          <div className="accent-rule" />
          <p>Start a conversation about your goals, the current compensation terms, tools and support available at PRIME.</p>
        </div>
        <div className="notice">
          <h3>Explore a career with PRIME.</h3>
          <p>Tell us about your experience and the kind of support you are looking for.</p>
          <LeadForm sourcePage="/join" intent="recruiting" kind="recruiting" subject="Recruiting inquiry: joining PRIME" />
          <p><a href="tel:+15194739992">519 473 9992</a></p>
        </div>
      </section>
    </>
  );
}
