import Link from 'next/link';
import { AGENTS } from '../lib/roster.mjs';
import { Founders } from './Founders';
import { LeadForm } from './LeadForm';

export function TeamGrid() {
  return (
    <>
      <section className="agent-hero">
        <div className="hc-kicker">OUR FOUNDERS</div>
        <h1>Find your PRIME connection.</h1>
        <div className="bar" />
        <p>Meet the people at PRIME Real Estate, Brokerage. Open a profile to contact someone directly, or call <a href="tel:+15194739992">519 473 9992</a> for help finding the right person for your property plans.</p>
      </section>
      <Founders />
      <section className="page team-heading">
        <h2 id="team-heading">The team</h2>
      </section>
      <section className="agent-grid" aria-labelledby="team-heading">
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
      <section className="page narrow" id="ask-prime">
        <h2>Not sure who to call?</h2>
        <p>Send a note to the PRIME team. We will help you reach the right person.</p>
        <LeadForm sourcePage="/our-team/" intent="general" subject="Not sure who to call" />
      </section>
    </>
  );
}
