'use client';

import { useMemo, useState } from 'react';
import { AGENTS } from '../lib/roster.mjs';
import { Founders } from './Founders';
import { LeadForm } from './LeadForm';
import { WEBSITE_PHONE_DISPLAY, WEBSITE_PHONE_TEL } from '../lib/site-config';

const FILTERS = [
  { id: 'all', label: 'All Specialists' },
  { id: 'residential', label: 'Residential & Luxury' },
  { id: 'waterfront', label: 'Waterfront' },
  { id: 'farms', label: 'Farms & Rural' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'leadership', label: 'Leadership' },
];

const DESKS: Record<string, { href: string; title: string; body: string }> = {
  waterfront: {
    href: '/waterfront/',
    title: 'Waterfront desk',
    body: 'Shoreline and cottage inquiries are routed through the brokerage to the waterfront specialist desk.',
  },
  farms: {
    href: '/farms/',
    title: 'Farms and rural desk',
    body: 'Farm and rural inquiries are routed through the brokerage to the farm and land specialist desk.',
  },
  commercial: {
    href: '/commercial/',
    title: 'Commercial desk',
    body: 'Commercial inquiries are routed through the brokerage to the commercial specialist desk.',
  },
};

export function TeamGrid() {
  const [filter, setFilter] = useState('all');
  const agents = useMemo(() => AGENTS.filter(agent => agent.slug !== 'justin-konikow'), []);
  const showAgents = filter === 'all' || filter === 'residential';
  const showFounders = filter === 'all' || filter === 'leadership' || filter === 'residential';
  const desk = DESKS[filter];

  return (
    <>
      <div className="team-intro">
        <section className="agent-hero">
          <div className="hc-kicker">OUR FOUNDERS</div>
          <h1>Find your PRIME connection.</h1>
          <div className="bar" />
          <p>Meet the people at PRIME Real Estate, Brokerage. Every inquiry comes through the brokerage at <a href={'tel:' + WEBSITE_PHONE_TEL}>{WEBSITE_PHONE_DISPLAY}</a> or <a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a>.</p>
        </section>
        {showFounders ? <Founders /> : null}
      </div>
      <section className="page team-heading">
        <h2 id="team-heading">The team</h2>
        <div className="team-filters" role="group" aria-label="Filter specialists">
          {FILTERS.map(item => (
            <button
              key={item.id}
              type="button"
              className={filter === item.id ? 'is-current' : ''}
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>
      {desk ? (
        <section className="page team-desk" data-team-desk={filter}>
          <h3>{desk.title}</h3>
          <p>{desk.body}</p>
          <p><a href={desk.href}>Open the specialist page</a></p>
        </section>
      ) : null}
      {showAgents ? (
        <section className="agent-grid" aria-labelledby="team-heading">
          {agents.map(agent => (
            <article className="agent-card" key={agent.slug} data-agent-card={agent.slug}>
              <div className="agent-card-link">
                <div className="frame">
                  <img src={agent.photo} alt={agent.name} />
                </div>
                <strong>{agent.name}</strong>
                <div className="title">{agent.title}</div>
              </div>
              <p className="agent-card-profile"><a href={'/agents/' + agent.slug + '/'}>Open profile</a></p>
              <p className="agent-card-phone">
                <a href={'tel:' + WEBSITE_PHONE_TEL}>{WEBSITE_PHONE_DISPLAY}</a>
              </p>
              <details className="agent-bio">
                <summary>Specialty details</summary>
                <p>{agent.bio || agent.name + ' is a Realtor with PRIME Real Estate Brokerage. Residential inquiries come through the brokerage.'}</p>
              </details>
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
      ) : null}
      <section className="page team-inquiry" id="ask-prime">
        <h2>Connect with PRIME</h2>
        <p>Send a note to the brokerage. It goes to info@primebrokerage.ca and the PRIME team follows up.</p>
        <LeadForm sourcePage="/our-team/" intent="general" subject="Connect with PRIME" />
      </section>
    </>
  );
}
