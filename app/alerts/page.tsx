import { pageMeta } from '../../components/seo';
import { SaveSearch } from '../../components/SaveSearch';
import { readablePlace } from '../../lib/community-search.mjs';

export const metadata = pageMeta(
  'Watch a search | PRIME Real Estate',
  'A local PRIME advisor watches the market and sends off-market and new matches tailored to you.',
  '/alerts',
  false,
);

export default async function AlertsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const rawArea = typeof query.area === 'string' ? query.area.replace(/[\r\n]/g, ' ').trim().slice(0, 120) : '';
  const area = readablePlace(rawArea);
  return (
    <main className="page narrow valuation-page form-page">
      <div className="eyebrow">A local advisor watches with you</div>
      <h1>Ask PRIME to watch a search.</h1>
      <p>A local PRIME advisor watches the market and sends off-market and new matches tailored to you.</p>
      <SaveSearch open compact sourcePage="/alerts/" area={area} criteria={area ? 'Active listings in ' + area : 'Active residential listings'} heading="" buttonLabel="Ask PRIME to watch this" />
    </main>
  );
}
