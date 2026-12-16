import Link from 'next/link';
import { AGENTS } from '../lib/roster.mjs';
import { Founders } from './Founders';
import { LeadForm } from './LeadForm';

const SOCIAL = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/primebrokerage.ca/',
    path: 'M8 3h8a5 5 0 015 5v8a5 5 0 01-5 5H8a5 5 0 01-5-5V8a5 5 0 015-5zm8 2H8a3 3 0 00-3 3v8a3 3 0 003 3h8a3 3 0 003-3V8a3 3 0 00-3-3zm-4 3.2A3.8 3.8 0 1112 16a3.8 3.8 0 010-7.6zm0 2A1.8 1.8 0 1012 14a1.8 1.8 0 000-3.6zM17.2 6.4a1 1 0 110 2 1 1 0 010-2z',
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/the-closers-real-estate-professionals/',
    path: 'M5 3a2 2 0 100 4 2 2 0 000-4zM3.5 8.5h3V21h-3V8.5zM10 8.5h2.9v1.7h.1c.4-.8 1.4-1.7 3-1.7 3.2 0 3.8 2.1 3.8 4.8V21h-3v-6.2c0-1.5 0-3.4-2.1-3.4s-2.4 1.6-2.4 3.3V21h-3V8.5z',
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@PrimeRealEstate',
    path: 'M22 8.2a3 3 0 00-2.1-2.1C18.2 5.6 12 5.6 12 5.6s-6.2 0-7.9.5A3 3 0 002 8.2 31 31 0 002 12a31 31 0 00.1 3.8 3 3 0 002.1 2.1c1.7.5 7.8.5 7.8.5s6.2 0 7.9-.5a3 3 0 002.1-2.1A31 31 0 0022 12a31 31 0 000-3.8zM10 15.5v-7l6 3.5-6 3.5z',
  },
];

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
          <article className="agent-card" key={agent.slug}>
            <Link className="agent-card-link" href={'/agents/' + agent.slug + '/'} aria-label={`Open ${agent.name}'s profile`}>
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
            <div className="agent-social">
              {SOCIAL.map(item => (
                <a key={item.label} href={item.href} aria-label={item.label} target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path fill="currentColor" d={item.path} />
                  </svg>
                </a>
              ))}
            </div>
          </article>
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
