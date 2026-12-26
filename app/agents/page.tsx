import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { Wave4Hero } from '../../components/Wave4Hero';
import { PageClose } from '../../components/PageClose';
import { AGENTS } from '../../lib/roster.mjs';

export const metadata = pageMeta(
  'PRIME Agents | PRIME Real Estate',
  'Meet PRIME agents and open a specialist profile for buyers and sellers across Southwestern Ontario.',
  '/agents',
);

export default function AgentsIndex() {
  return (
    <main className="agents-index">
      <Wave4Hero
        image="/images/areas/area-london.jpg"
        imageAlt="Downtown London streetscape photographed by PRIME Media"
        kicker="PRIME agents"
        title="Find the specialist who fits the search."
        lede="Open a profile for specialties, areas served, and a brokerage contact path. Every inquiry comes through PRIME."
        primaryHref="#agent-directory"
        primaryLabel="Browse the directory"
        secondaryHref="/our-team/"
        secondaryLabel="See Our Team"
      />
      <section className="page" id="agent-directory">
        <h2>Agent directory</h2>
        <div className="agent-directory-grid">
          {AGENTS.map(agent => (
            <article key={agent.slug} className="agent-directory-card">
              <img src={agent.photo} alt={agent.name} />
              <h3><Link href={'/agents/' + agent.slug + '/'}>{agent.name}</Link></h3>
              <p>{agent.title}</p>
              <p><Link className="button" href={'/agents/' + agent.slug + '/'}>Open profile</Link></p>
            </article>
          ))}
        </div>
      </section>
      <PageClose
        title="Need a specialist matched to the property?"
        body="Tell PRIME the area and the property class. The brokerage routes the inquiry to the right desk."
        primaryHref="/contact-us/"
        primaryLabel="Talk to PRIME"
        secondaryHref="/find-an-agent/"
        secondaryLabel="Find an agent"
      />
    </main>
  );
}
