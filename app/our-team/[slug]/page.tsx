import { notFound } from 'next/navigation';
import { pageMeta } from '../../../components/seo';
import { AgentProfile } from '../../../components/AgentProfile';
import { AGENTS } from '../../../lib/roster.mjs';
import { agentProfile } from '../../../lib/wave4.mjs';
import { searchActiveResidential } from '../../../lib/active-listings.mjs';

export const dynamic = 'force-dynamic';
export const dynamicParams = false;

export function generateStaticParams() {
  return AGENTS.map(agent => ({ slug: agent.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = agentProfile(slug);
  if (!profile) return {};
  return pageMeta(profile.name + ' | PRIME Real Estate', profile.name + ' helps buyers and sellers through PRIME Real Estate Brokerage.', '/our-team/' + slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = agentProfile(slug);
  if (!profile) notFound();
  const result = await searchActiveResidential({ city: 'London', asset: 'residential', transaction: 'sale' }, { env: process.env });
  return <AgentProfile profile={profile} listings={(result.listings || []).slice(0, 3)} />;
}
