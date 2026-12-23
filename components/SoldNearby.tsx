import { cookies } from 'next/headers';
import { SoldGatePlaceholder } from '../lib/sold-gate.mjs';
import { createVowClient } from '../lib/vow-client.mjs';
import { consumerAccounts, consumerSoldEnabled } from '../lib/consumer-portal.mjs';
import { appendVowAudit, auditDirectory } from '../lib/vow-audit.mjs';
import { listingCardAttribution } from '../lib/listing-attribution.mjs';
import { assertVowRateLimit } from '../lib/vow-rate-limit.mjs';
import { VOW_DAILY_SOLD_MESSAGE, VOW_REVOKED_MESSAGE } from '../lib/vow-access.mjs';

function money(value: number | null) {
  if (value == null) return 'Price not reported';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

export function SoldPlaceholder({ area, noun = 'homes' }: { area: string; noun?: string }) {
  return <SoldGatePlaceholder area={area} noun={noun} />;
}

function PrimeAgentNote() {
  return (
    <p className="vow-internal-note" data-vow-role="prime_agent">
      You are signed in with a PRIME team account. Heavy CMA and comparable pulling stays in PropTx Matrix.
    </p>
  );
}

export async function SoldNearby({ city, area, noun = 'homes' }: { city: string; area: string; noun?: string }) {
  const jar = await cookies();
  const token = jar.get('prime_consumer')?.value || '';
  let session = null;
  try { session = token ? await consumerAccounts().resolveSession(token, 'sold.search.requested') : null; }
  catch { session = null; }
  if (!session && token) {
    try {
      const access = await consumerAccounts().readAccess(token);
      if (access.revoked) {
        return (
          <aside className="sold-nearby" data-sold-gate="revoked">
            <h2>Recently sold nearby</h2>
            <p role="alert">{VOW_REVOKED_MESSAGE}</p>
          </aside>
        );
      }
    } catch { /* signed-out placeholder stays the safe fallback */ }
  }
  if (!session) return <SoldGatePlaceholder area={area} noun={noun} />;
  if (!consumerSoldEnabled()) {
    return (
      <aside className="sold-nearby" data-sold-gate="signed-in">
        {session.role === 'prime_agent' ? <PrimeAgentNote /> : null}
        <h2>Recently sold nearby</h2>
        <p>Sold prices are not available on this server right now.</p>
      </aside>
    );
  }
  try {
    assertVowRateLimit({ key: 'sold:' + session.accountId, limit: 30, windowMs: 10 * 60 * 1000 });
    await consumerAccounts().assertSoldLookupBudget(session.accountId);
    const client = createVowClient({
      enabled: true,
      env: process.env,
      resolveSession: async () => session,
      authorizeMemberContext: async () => false,
    });
    const result = await client.searchSold({}, { city, limit: 6, page: 1 });
    const listings = Array.isArray(result.listings) ? result.listings.slice(0, 6) : [];
    await consumerAccounts().recordSoldLookups(session.accountId, listings.filter((row): row is NonNullable<typeof row> => Boolean(row)).map(row => row.id));
    await appendVowAudit({
      directory: auditDirectory(),
      action: 'vow.search',
      actor: session.accountId,
      role: session.role,
      detail: { city, count: listings.length },
    });
    return (
      <aside className="sold-nearby" data-sold-gate="signed-in">
        {session.role === 'prime_agent' ? <PrimeAgentNote /> : null}
        <h2>Recently sold nearby</h2>
        <p>Residential sales only. One search shows at most 100 listings. This is not a bulk export.</p>
        {listings.some(Boolean) ? listings.map(row => row ? (
          <article key={row.id} className="sold-card" data-listing-card="true">
            <p className="sold-price">{money(row.soldPrice)}</p>
            <p>{row.address || 'Address withheld by the seller'}</p>
            <p>{[row.city, row.soldDate].filter(Boolean).join(' · ')}</p>
            <p className="broker listing-card-broker">{listingCardAttribution(row)}</p>
          </article>
        ) : null) : <p>No residential sales in this search right now.</p>}
      </aside>
    );
  } catch (error) {
    const status = error && typeof error === 'object' && 'status' in error ? Number(error.status) : 0;
    const message = status === 429 ? VOW_DAILY_SOLD_MESSAGE : status === 403 && error instanceof Error ? error.message : 'Sold prices are not available on this server right now.';
    return (
      <aside className="sold-nearby" data-sold-gate="signed-in">
        {session.role === 'prime_agent' ? <PrimeAgentNote /> : null}
        <h2>Recently sold nearby</h2>
        <p role={status === 429 || status === 403 ? 'alert' : undefined}>{message}</p>
      </aside>
    );
  }
}
