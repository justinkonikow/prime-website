import { cookies } from 'next/headers';
import Link from 'next/link';
import { pageMeta } from '../../../components/seo';
import { AGENT_COMP_COOKIE, readAgentCompSession, readCompSelection } from '../../../lib/agent-comp.mjs';
import { BOARD_CATALOG } from '../../../lib/board-catalog.mjs';
import { formatCad } from '../../../lib/sold-search.mjs';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../../../lib/vow-policy.mjs';

export const dynamic = 'force-dynamic';
export const metadata = pageMeta(
  'Selected comps | PRIME Real Estate',
  'A licensed agent can print a short residential comp list.',
  '/sold/comps',
  false,
);

export default async function CompPrintPage() {
  const jar = await cookies();
  const session = readAgentCompSession(jar.get(AGENT_COMP_COOKIE)?.value, process.env, Date.now());
  if (!session) {
    return (
      <main className="page">
        <h1>Selected comps</h1>
        <p>Please sign in as a licensed PRIME agent.</p>
        <p><Link href="/sold/">Sold search</Link></p>
      </main>
    );
  }
  const items = await readCompSelection(session, process.env);
  return (
    <main className="page agent-comp-print">
      <h1>Selected residential comps</h1>
      <p>{BOARD_CATALOG.trreb_vow.disclaimer}</p>
      <p><Link href="/api/agent-comp/pdf">Download PDF</Link></p>
      <table className="agent-comp-table">
        <thead>
          <tr><th>Address</th><th>City</th><th>Type</th><th>Beds</th><th>Baths</th><th>Sold</th><th>Price</th><th>Brokerage</th></tr>
        </thead>
        <tbody>
          {items.map((item: { id: string; address: string | null; city: string | null; propertyType: string | null; beds: number | null; baths: number | null; soldDate: string | null; soldPrice: number | null; listOfficeName: string | null }) => (
            <tr key={item.id}>
              <td>{item.address || 'Address withheld'}</td>
              <td>{item.city}</td>
              <td>{item.propertyType}</td>
              <td>{item.beds ?? ''}</td>
              <td>{item.baths ?? ''}</td>
              <td>{item.soldDate}</td>
              <td>{formatCad(item.soldPrice)}</td>
              <td>Listing brokerage: {item.listOfficeName}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!items.length ? <p>No comps selected.</p> : null}
      <p className="notice">{VOW_RELIABLE_NOTICE}</p>
      <p className="notice">{VOW_BONA_FIDE_NOTICE}</p>
      <p className="notice">{VOW_NOT_FULL_ACCESS_NOTICE}</p>
      <p className="notice">{VOW_COPYRIGHT_NOTICE}</p>
    </main>
  );
}
