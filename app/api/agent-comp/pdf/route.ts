import { cookies } from 'next/headers';
import { AGENT_COMP_COOKIE, compsPdf, readAgentCompSession, readCompSelection } from '../../../../lib/agent-comp.mjs';

export async function GET() {
  const jar = await cookies();
  const session = readAgentCompSession(jar.get(AGENT_COMP_COOKIE)?.value, process.env, Date.now());
  if (!session) return new Response('Please sign in as a licensed PRIME agent.', { status: 401 });
  const items = await readCompSelection(session, process.env);
  const pdf = compsPdf(items);
  return new Response(pdf, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="prime-residential-comps.pdf"',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
