import { cookies } from 'next/headers';
import { pageMeta } from '../../components/seo';
import { SoldView } from '../../components/SoldView';
import { VowSessionTouch } from '../../components/VowSessionTouch';
import { readMemberSession } from '../../lib/member-session.mjs';
import { memberSoldResult } from '../../lib/member-sold.mjs';
import { VowError } from '../../lib/vow-client.mjs';
import { appendVowAudit, auditDirectory } from '../../lib/vow-audit.mjs';
import { assertVowRateLimit } from '../../lib/vow-rate-limit.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../../lib/vow-policy.mjs';

export const dynamic = 'force-dynamic';
export const metadata = pageMeta(
  'Member sold search | PRIME Real Estate',
  'Signed-in PRIME members can review displayable residential sales. This is not a public search and it is not a bulk export.',
  '/sold',
  false,
);

type Query = Record<string, string | undefined>;

export default async function SoldPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const jar = await cookies();
  const session = readMemberSession(jar.get('prime_member')?.value, process.env, Date.now());
  const input = { city: 'London', preset: '90', ...query };

  return (
    <main className="page">
      <div className="eyebrow">Members · residential sold data</div>
      <h1>Sold search</h1>
      <p>Residential sales for signed-in PRIME members. Rentals are excluded. Records without display permission or a listing brokerage are hidden. A missing price stays missing. One search returns at most 100 listings.</p>
      {session && <VowSessionTouch />}
      {session && <form action="/api/member/logout" method="post"><button type="submit">Sign out {session.name}</button></form>}
      {!session ? <Login error={query.error} /> : <Results session={session} input={input} query={query} />}
      <p className="notice">{VOW_RELIABLE_NOTICE}</p>
      <p className="notice">{VOW_BONA_FIDE_NOTICE}</p>
      <p className="notice">{VOW_NOT_FULL_ACCESS_NOTICE}</p>
      <p className="notice">{VOW_COPYRIGHT_NOTICE}</p>
    </main>
  );
}

function Login({ error }: { error?: string }) {
  return (
    <form className="notice" action="/api/member/login" method="post">
      <h2>Member sign-in</h2>
      <p>Sold search stays behind a member session. This preview accepts a roster email and the server password. The session ends after 60 minutes without activity. A PropTx reviewer signs in with the account supplied in the server environment.</p>
      {error && <p className="notice" role="alert">{error}</p>}
      <label>Work email<input name="email" type="email" required autoComplete="username" defaultValue="alex@primebrokerage.ca" /></label>
      <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
      <button type="submit">Sign in</button>
    </form>
  );
}

async function Results({ session, input, query }: { session: { email?: string; role?: string }; input: Query; query: Query }) {
  try {
    assertVowRateLimit({ key: 'search:' + (session.email || 'member'), limit: 30, windowMs: 10 * 60 * 1000 });
    const { mode, result } = await memberSoldResult(input, session);
    await appendVowAudit({
      directory: auditDirectory(),
      action: 'vow.search',
      actor: session.email || '',
      role: session.role || '',
      detail: { city: result.city, count: result.displayableCount, capped: result.capped },
    });
    return <SoldView result={result} query={{ ...query, city: query.city || 'London', preset: query.preset || '90' }} mode={mode} focus={query.focus} />;
  } catch (error) {
    const message = error instanceof VowError ? error.message : 'Sold search is unavailable.';
    return <p className="note" role="alert">{message}</p>;
  }
}
