import Link from 'next/link';
import { teamStripAgents } from '../lib/roster.mjs';

export function TeamStrip({ slugs }: { slugs?: string[] }) {
  const agents = teamStripAgents(slugs).filter((agent): agent is NonNullable<typeof agent> => Boolean(agent));
  return (
    <section className="team-strip" aria-labelledby="meet-the-team">
      <h2 id="meet-the-team">Meet the team</h2>
      <p>These are people on the PRIME roster. Inquiries come through the brokerage at 519-473-9992.</p>
      <ul>
        {agents.map(agent => (
          <li key={agent.slug}>
            <Link href={'/agents/' + agent.slug + '/'}>
              <img src={agent.photo} alt={agent.name + ', ' + agent.title} />
              <strong>{agent.name}</strong>
              <span>{agent.title}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p><Link href="/our-team/">See the full roster</Link></p>
    </section>
  );
}
