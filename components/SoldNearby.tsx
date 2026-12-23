import { cookies } from 'next/headers';
import { SoldGatePlaceholder } from '../lib/sold-gate.mjs';
import { createVowClient } from '../lib/vow-client.mjs';
import { consumerAccounts, consumerSoldEnabled } from '../lib/consumer-portal.mjs';
import { appendVowAudit, auditDirectory } from '../lib/vow-audit.mjs';
import { listingCardAttribution } from '../lib/listing-attribution.mjs';
import { assertVowRateLimit } from '../lib/vow-rate-limit.mjs';

function money(value: number | null) {
  if (value == null) return 'Price not reported';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

export function SoldPlaceholder({ area, noun = 'homes' }: { area: string; noun?: string }) {
  return <SoldGatePlaceholder area={area} noun={noun} />;
}

export async function SoldNearby({ city, area, noun = 'homes' }: { city: string; area: string; noun?: string }) {
  const jar = await cookies();
  const token = jar.get('prime_consumer')?.value || '';
  let session = null;
  try { session = token ? await consumerAccounts().resolveSession(token, 'sold.search.requested') : null; }
  catch { session = null; }
  if (!session) return <SoldPlaceholder area={area} noun={noun} />;
  if (!consumerSoldEnabled()) {
    return (
      <aside className="sold-nearby" data-sold-gate="signed-in">
        <h2>Recently sold nearby</h2>
        <p>Sold prices are not available on this server right now.</p>
      </aside>
    );
  }
  try {
    assertVowRateLimit({ key: 'sold:' + session.accountId, limit: 30, windowMs: 10 * 60 * 1000 });
    const client = createVowClient({
      enabled: true,
      env: process.env,
      resolveSession: async () => session,
      authorizeMemberContext: async () => false,
    });
    const result = await client.searchSold({}, { city, limit: 6, page: 1 });
    const listings = Array.isArray(result.listings) ? result.listings.slice(0, 6) : [];
    await appendVowAudit({
      directory: auditDirectory(),
      action: 'vow.search',
      actor: session.accountId,
      role: 'client',
      detail: { city, count: listings.length },
    });
    return (
      <aside className="sold-nearby" data-sold-gate="signed-in">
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
  } catch {
    return (
      <aside className="sold-nearby" data-sold-gate="signed-in">
        <h2>Recently sold nearby</h2>
        <p>Sold prices are not available on this server right now.</p>
      </aside>
    );
  }
}
