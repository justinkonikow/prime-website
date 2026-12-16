import { cookies } from 'next/headers';
import Link from 'next/link';
import { pageMeta } from '../../../components/seo';
import { AGENT_COMP_COOKIE, agentLogForAdmin, readAgentCompSession, readAllowlist } from '../../../lib/agent-comp.mjs';

export const dynamic = 'force-dynamic';
export const metadata = pageMeta(
  'Licensed agents | PRIME Real Estate',
  'Administrators add or remove licensed PRIME agents for residential sold comps.',
  '/sold/agents',
  false,
);

export default async function AgentAdminPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  const jar = await cookies();
  const session = await readAgentCompSession(jar.get(AGENT_COMP_COOKIE)?.value, process.env, Date.now());
  if (!session || session.admin !== true) {
    return (
      <main className="page">
        <h1>Licensed agents</h1>
        <p>Sign in with your PRIME administrator email to manage agent access.</p>
        <p><Link href="/sold/">Sign in on the agent sold search</Link></p>
        <p>An agent asks the brokerage to be added. An administrator then confirms the work email on this page.</p>
      </main>
    );
  }
  const people = await readAllowlist(process.env);
  let log: { at: string; who: string; action: string; query: Record<string, string>; viewId: string }[] = [];
  try { log = await agentLogForAdmin(session, process.env); }
  catch { log = []; }

  return (
    <main className="page">
      <h1>Licensed agents</h1>
      <p>Add a primebrokerage.ca work email for an agent the brokerage has approved. People in the administrator setting stay able to sign in without being on this list.</p>
      {query.saved ? <p role="status">The list was updated.</p> : null}
      {query.error ? <p role="alert">{query.error}</p> : null}
      <form action="/api/agent-comp/allowlist" method="post" className="agent-comp-form">
        <input type="hidden" name="action" value="add" />
        <label>Work email <input name="email" type="email" required maxLength={120} /></label>
        <label>Licensed <input name="licensed" type="checkbox" value="yes" defaultChecked /></label>
        <button type="submit">Save person</button>
      </form>
      <ul>
        {people.map((person: { email: string; licensed: boolean }) => (
          <li key={person.email}>
            {person.email} {person.licensed ? 'licensed' : 'not licensed'}
            <form action="/api/agent-comp/allowlist" method="post">
              <input type="hidden" name="action" value="remove" />
              <input type="hidden" name="email" value={person.email} />
              <button type="submit">Remove</button>
            </form>
          </li>
        ))}
      </ul>
      <h2>PropTx password audit</h2>
      <p>Download the recoverable consumer password record for a PropTx audit request. The download is logged. It is not shown on this page.</p>
      <form action="/api/account/password-audit" method="post">
        <button type="submit">Download the PropTx password audit</button>
      </form>
      <h2>Search and view log</h2>
      <p>Sign-ins, concurrent sign-ins, searches, and record views. Entries older than 12 months are removed.</p>
      <table className="agent-comp-table">
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Filters</th><th>Record</th></tr></thead>
        <tbody>
          {log.map((entry, index) => (
            <tr key={entry.at + entry.who + index}>
              <td>{entry.at}</td>
              <td>{entry.who}</td>
              <td>{entry.action}</td>
              <td>{entry.query ? entry.query.city : ''}</td>
              <td>{entry.viewId || ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p><Link href="/sold/">Back to sold search</Link></p>
    </main>
  );
}
