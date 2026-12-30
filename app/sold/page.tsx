import { cookies, headers } from 'next/headers';
import { pageMeta } from '../../components/seo';
import { SoldView } from '../../components/SoldView';
import { VowSessionTouch } from '../../components/VowSessionTouch';
import { clientAddress } from '../../lib/client-address.mjs';
import { readActiveMemberSession } from '../../lib/member-session.mjs';
import { memberSoldResult } from '../../lib/member-sold.mjs';
import { VowError } from '../../lib/vow-client.mjs';
import { appendVowAudit, auditDirectory } from '../../lib/vow-audit.mjs';
import { assertVowRateLimit } from '../../lib/vow-rate-limit.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../../lib/vow-policy.mjs';
import { MemberSoldSignIn, SoldPreviewGrid } from '../../lib/sold-gate.mjs';
import { AgentCompPanel } from '../../components/AgentCompPanel';
import { AGENT_COMP_COOKIE, readAgentCompSession } from '../../lib/agent-comp.mjs';
import { VowAccountBar } from '../../components/VowAccountBar';
import { Wave4Hero } from '../../components/Wave4Hero';

export const dynamic = 'force-dynamic';
export const metadata = pageMeta(
  'Member sold search | PRIME Real Estate',
  'Signed-in PRIME members can review residential sales. This is not a public search and it is not a bulk export.',
  '/sold',
  false,
);

type Query = Record<string, string | undefined>;

export default async function SoldPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const jar = await cookies();
  const session = await readActiveMemberSession(jar.get('prime_member')?.value, process.env, Date.now());
  const agent = await readAgentCompSession(jar.get(AGENT_COMP_COOKIE)?.value, process.env, Date.now());
  const input = { city: 'London', preset: '90', ...query };

  return (
    <main className="sold-page">
      <Wave4Hero
        image="/images/areas/area-london.jpg"
        imageAlt="Downtown London streetscape photographed by PRIME Media"
        kicker="Members · residential sold data"
        title="Sold prices, after you sign in"
        lede="Compare recent residential sales across Southwestern Ontario. Create a free account to open sold prices, sale dates, and nearby comparisons."
        primaryHref="/account/?intent=sold"
        primaryLabel="Create a free account"
        secondaryHref="#sold-member-gate"
        secondaryLabel="Sign in"
      />
      <div className="page sold-search-body">
      <VowAccountBar />
      {session && <VowSessionTouch />}
      {session && <form action="/api/member/logout" method="post"><button type="submit">Sign out {session.name}</button></form>}
      {!session ? <SoldPreviewGrid /> : null}
      <p><a href="/account/">Looking for sold home prices as a buyer or seller? Create a free PRIME account</a></p>
      <div id="sold-member-gate">
      {!session ? <MemberSoldSignIn error={query.error} /> : <Results session={session} input={input} query={query} />}
      </div>
      <AgentCompPanel agent={agent} query={query} />
      <p className="sold-search-cap">One search returns at most 100 listings.</p>
      <p className="notice">{VOW_RELIABLE_NOTICE}</p>
      <p className="notice">{VOW_BONA_FIDE_NOTICE}</p>
      <p className="notice">{VOW_NOT_FULL_ACCESS_NOTICE}</p>
      <p className="notice">{VOW_COPYRIGHT_NOTICE}</p>
      </div>
    </main>
  );
}

async function Results({ session, input, query }: { session: { email?: string; role?: string; sid?: string }; input: Query; query: Query }) {
  const ip = clientAddress({ headers: await headers() });
  try {
    assertVowRateLimit({ key: 'search:' + (session.email || 'member'), limit: 30, windowMs: 10 * 60 * 1000 });
    const { mode, result } = await memberSoldResult(input, session);
    await appendVowAudit({
      directory: auditDirectory(),
      action: 'vow.search',
      actor: session.email || '',
      role: session.role || '',
      detail: { city: result.city, count: result.displayableCount, capped: result.capped, ip, sessionId: session.sid || '' },
    });
    if (query.focus && /^[A-Za-z0-9_-]{1,100}$/.test(query.focus)) {
      const shown = result.listings.some(row => row?.id === query.focus) || result.displayable.some(row => row?.id === query.focus);
      await appendVowAudit({
        directory: auditDirectory(),
        action: 'vow.detail',
        actor: session.email || '',
        role: session.role || '',
        detail: { listingKey: query.focus, count: shown ? 1 : 0, ip, sessionId: session.sid || '' },
      });
    }
    return <SoldView result={result} query={{ ...query, city: query.city || 'London', preset: query.preset || '90' }} mode={mode} focus={query.focus} />;
  } catch (error) {
    const message = error instanceof VowError ? error.message : 'Sold search is unavailable.';
    return <p className="note" role="alert">{message}</p>;
  }
}
