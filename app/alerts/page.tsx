import { pageMeta } from '../../components/seo';
import { SaveSearch } from '../../components/SaveSearch';
import { readablePlace } from '../../lib/community-search.mjs';

export const metadata = pageMeta(
  'Watch a search | PRIME Real Estate',
  'Ask the PRIME team to watch a search or a property. A specialist emails matching properties. This is not an automated alert.',
  '/alerts',
  false,
);

export default async function AlertsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const rawArea = typeof query.area === 'string' ? query.area.replace(/[\r\n]/g, ' ').trim().slice(0, 120) : '';
  const area = readablePlace(rawArea);
  return (
    <main className="page narrow valuation-page form-page">
      <div className="eyebrow">One request · no automated emails</div>
      <h1>Ask PRIME to watch a search.</h1>
      <p>Leave your email and the area you care about. A PRIME specialist follows up, including when you want an area update. This is not an automated alert.</p>
      <SaveSearch open sourcePage="/alerts/" area={area} criteria={area ? 'Active listings in ' + area : 'Active residential listings'} heading="Ask PRIME to watch this search" buttonLabel="Ask PRIME to watch this" />
    </main>
  );
}
