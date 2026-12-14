import Link from 'next/link';
import { cookies } from 'next/headers';
import { createVowClient } from '../lib/vow-client.mjs';
import { consumerAccounts, consumerSoldEnabled } from '../lib/consumer-portal.mjs';
import { appendVowAudit, auditDirectory } from '../lib/vow-audit.mjs';
import { assertVowRateLimit } from '../lib/vow-rate-limit.mjs';

function money(value: number | null) {
  if (value == null) return 'Price not reported';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

export function SoldPlaceholder({ area }: { area: string }) {
  const place = area || 'this area';
  return (
    <aside className="sold-nearby sold-nearby-locked" data-sold-gate="signed-out">
      <h2>Recently sold nearby</h2>
      <p>See what similar homes sold for.</p>
      <div className="sold-blur" aria-hidden="true"><span /><span /><span /></div>
      <p><Link className="button" href={'/account/?intent=sold&area=' + encodeURIComponent(place)}>Sign in free to see sold prices nearby</Link></p>
    </aside>
  );
}

export async function SoldNearby({ city, area }: { city: string; area: string }) {
  const jar = await cookies();
  const token = jar.get('prime_consumer')?.value || '';
  let session = null;
  try { session = token ? await consumerAccounts().resolveSession(token, 'sold.search.requested') : null; }
  catch { session = null; }
  if (!session) return <SoldPlaceholder area={area} />;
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
            <p className="broker">Listing brokerage: {row.listOfficeName}</p>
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
