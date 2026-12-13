import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { AGENTS } from '../../lib/roster.mjs';

export const metadata = pageMeta(
  'Our Team | PRIME Real Estate',
  'Meet the people at PRIME Real Estate, Brokerage.',
  '/our-team/',
);

export default function TeamPage() {
  return (
    <>
      <section className="agent-hero">
        <div className="hc-kicker">Our Agents</div>
        <h1>Find your PRIME connection.</h1>
        <div className="bar" />
        <p>Meet the people at PRIME Real Estate, Brokerage. Open a profile to contact someone directly, or call <a href="tel:+15194739992">519 473 9992</a> for help finding the right person for your property plans.</p>
      </section>
      <section className="agent-grid">
        {AGENTS.map((agent, index) => (
          <Link className="agent-card" href={'/agents/' + agent.slug + '/'} key={agent.slug} aria-label={`Open ${agent.name}'s profile`}>
            <div className="frame">
              <img src={agent.photo} alt={agent.name} />
              <span className="num">{String(index + 1).padStart(2, '0')}</span>
            </div>
            <strong>{agent.name}</strong>
            <div className="title">{agent.title}</div>
            <div className="meta">
              <div>{agent.email}</div>
              {agent.phone ? <div>{agent.phone}</div> : null}
            </div>
          </Link>
        ))}
      </section>
      <p className="notice agent-note">Titles are shown as they appeared on the recovered public roster, including Broker of Record on the joint Justin and Shannon card. Confirm them before launch. Amanda Pittao is not listed; a migration note says she has left.</p>
    </>
  );
}
