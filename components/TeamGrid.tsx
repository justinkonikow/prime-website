import { AGENTS } from '../lib/roster.mjs';
import { Founders } from './Founders';
import { LeadForm } from './LeadForm';
import { WEBSITE_PHONE_DISPLAY, WEBSITE_PHONE_TEL } from '../lib/site-config';

export function TeamGrid() {
  return (
    <>
      <div className="team-intro">
        <section className="agent-hero">
          <div className="hc-kicker">OUR FOUNDERS</div>
          <h1>Find your PRIME connection.</h1>
          <div className="bar" />
          <p>Meet the people at PRIME Real Estate, Brokerage. Every inquiry comes through the brokerage at <a href={'tel:' + WEBSITE_PHONE_TEL}>{WEBSITE_PHONE_DISPLAY}</a> or <a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a>.</p>
        </section>
        <Founders />
      </div>
      <section className="page team-heading">
        <h2 id="team-heading">The team</h2>
      </section>
      <section className="agent-grid" aria-labelledby="team-heading">
        {AGENTS.filter(agent => agent.slug !== 'justin-konikow').map(agent => (
          <article className="agent-card" key={agent.slug} data-agent-card={agent.slug}>
            <div className="agent-card-link">
              <div className="frame">
                <img src={agent.photo} alt={agent.name} />
              </div>
              <strong>{agent.name}</strong>
              <div className="title">{agent.title}</div>
            </div>
            <p className="agent-card-phone">
              <a href={'tel:' + WEBSITE_PHONE_TEL}>{WEBSITE_PHONE_DISPLAY}</a>
            </p>
            <details className="agent-ask">
              <summary>Ask about {agent.name}</summary>
              <LeadForm
                sourcePage="/our-team/"
                intent="general"
                agentEmail={agent.email}
                subject={'Inquiry for ' + agent.name}
              />
            </details>
          </article>
        ))}
      </section>
      <section className="page narrow" id="ask-prime">
        <h2>Connect with PRIME</h2>
        <p>Send a note to the brokerage. It goes to info@primebrokerage.ca and the PRIME team follows up.</p>
        <LeadForm sourcePage="/our-team/" intent="general" subject="Connect with PRIME" />
      </section>
    </>
  );
}
