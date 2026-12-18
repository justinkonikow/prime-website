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
  return pageMeta(agent.name + ' | PRIME Real Estate', agent.name + ' at PRIME Real Estate, Brokerage. Inquiries go to the brokerage.', '/agents/' + slug);
}

export default async function AgentProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agent = agentBySlug(slug);
  if (!agent) notFound();
  return (
    <article className="agent-profile">
      <JsonLd data={agentJsonLd(agent)} />
      <div className="frame"><img src={agent.photo} alt={agent.name} /></div>
      <div className="copy">
        <div className="hc-kicker">{agent.title}</div>
        <h1>{agent.name}</h1>
        <p><a href="tel:+15194739992">519-473-9992</a> · <a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
        <div className="accent-rule" />
        {agent.bio ? <p>{agent.bio}</p> : (
          <p>{agent.name} is part of PRIME Real Estate, Brokerage. Share your plans through the brokerage and the team will follow up.</p>
        )}
        <h2>Connect with PRIME</h2>
        <LeadForm sourcePage={'/agents/' + agent.slug} subject={'Connect with PRIME about ' + agent.name} />
        <p><Link href="/our-team/">Back to the team</Link></p>
      </div>
    </article>
  );
}
