import { pageMeta } from '../../components/seo';
import { SaveSearch } from '../../components/SaveSearch';
import { readablePlace } from '../../lib/community-search.mjs';
import { Wave4Hero } from '../../components/Wave4Hero';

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
    <main className="alerts-page">
      <Wave4Hero
        image="/images/areas/area-london.jpg"
        imageAlt="Downtown London streetscape photographed by PRIME Media"
        kicker="A local advisor watches with you"
        title="Ask PRIME to watch a search."
        lede="A local PRIME advisor watches the market and sends off-market and new matches tailored to you."
        primaryHref="#watch-search"
        primaryLabel="Start a search watch"
        secondaryHref="/listings/"
        secondaryLabel="Search homes first"
      />
      <section className="page narrow valuation-page form-page" id="watch-search">
        <h2>What a specialist watches</h2>
        <ul>
          <li>The town, community, or shoreline you name</li>
          <li>The property class that fits the search</li>
          <li>New matches a person can send by email</li>
        </ul>
        <SaveSearch open compact sourcePage="/alerts/" area={area} criteria={area ? 'Active listings in ' + area : 'Active residential listings'} heading="" buttonLabel="Ask PRIME to watch this" />
      </section>
    </main>
  );
}
