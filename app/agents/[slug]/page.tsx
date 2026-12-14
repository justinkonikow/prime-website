import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMeta } from '../../../components/seo';
import { JsonLd } from '../../../components/JsonLd';
import { LeadForm } from '../../../components/LeadForm';
import { AGENTS, agentBySlug } from '../../../lib/roster.mjs';
import { agentJsonLd } from '../../../lib/structured-data.mjs';

export function generateStaticParams() {
  return AGENTS.map(agent => ({ slug: agent.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agent = agentBySlug(slug);
  if (!agent) return {};
  return pageMeta(agent.name + ' | PRIME Real Estate', 'Contact ' + agent.name + ' at PRIME Real Estate, Brokerage.', '/agents/' + slug);
}

export default async function AgentProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agent = agentBySlug(slug);
  if (!agent) notFound();
  const first = agent.name.split('&')[0].trim().split(' ')[0];
  return (
    <article className="agent-profile">
      <JsonLd data={agentJsonLd(agent)} />
      <div className="frame"><img src={agent.photo} alt={agent.name} /></div>
      <div className="copy">
        <div className="hc-kicker">{agent.title}</div>
        <h1>{agent.name}</h1>
        <p><a href={'mailto:' + agent.email}>{agent.email}</a>{agent.phone ? <> · <a href={'tel:' + agent.phone.replace(/\s/g, '')}>{agent.phone}</a></> : null}</p>
        <div className="accent-rule" />
        {agent.bio ? <p>{agent.bio}</p> : (
          <>
            <p>Contact {agent.name} at PRIME Real Estate, Brokerage to discuss your property plans, the area you are considering and the services you need.</p>
            <p>Reach {first} directly at <a href={'mailto:' + agent.email}>{agent.email}</a>{agent.phone ? <> or <a href={'tel:' + agent.phone.replace(/\s/g, '')}>{agent.phone}</a></> : null} for a conversation about your search.</p>
          </>
        )}
        {agent.slug === 'justin-konikow' && <p className="notice">The Broker of Record line is taken from the recovered roster and still needs confirmation.</p>}
        <h2>Contact this agent</h2>
        <LeadForm sourcePage={'/agents/' + agent.slug} agentEmail={agent.email} subject={'Inquiry for ' + agent.name} />
        <p><Link href="/our-team/">Back to the team</Link></p>
      </div>
    </article>
  );
}
