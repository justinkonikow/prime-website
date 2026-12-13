import { pageMeta } from '../../components/seo';
import { SaveSearch } from '../../components/SaveSearch';

export const metadata = pageMeta(
  'Watch a search | PRIME Real Estate',
  'Ask the PRIME team to watch a search or a property. A specialist emails matching properties. This is not an automated alert.',
  '/alerts',
  false,
);

export default function AlertsPage() {
  return (
    <main className="page narrow valuation-page">
      <div className="eyebrow">Email only · no account</div>
      <h1>Ask PRIME to watch a search.</h1>
      <p>Leave your email and the area you care about. A PRIME specialist follows up. This is not an automated alert. Sold search stays with signed-in members.</p>
      <SaveSearch open sourcePage="/alerts/" criteria="Active residential listings" heading="Ask PRIME to watch this search" buttonLabel="Ask PRIME to watch this" />
      <section>
        <h2>Ask for an area update</h2>
        <SaveSearch
          sourcePage="/alerts/"
          alertKind="market_update"
          assetClass="residential"
          criteria="A market update for this area, using active listings only"
          heading="Ask PRIME for an area update"
          buttonLabel="Ask PRIME to watch this"
        />
      </section>
    </main>
  );
}
