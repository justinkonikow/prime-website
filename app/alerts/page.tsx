import { pageMeta } from '../../components/seo';
import { SaveSearch } from '../../components/SaveSearch';

export const metadata = pageMeta(
  'Saved searches | PRIME Real Estate',
  'Save a search, watch a property, or request a free area update with your email. No account is required.',
  '/alerts',
  false,
);

export default function AlertsPage() {
  return (
    <main className="page narrow">
      <div className="eyebrow">Email only · no account</div>
      <h1>Save a search or get a market update.</h1>
      <p>Property Portal and saved-search buttons land here. Sold records stay behind member sign-in.</p>
      <SaveSearch open sourcePage="/alerts/" criteria="Active residential listings" buttonLabel="Save this search" />
      <section>
        <h2>Free market update by area</h2>
        <SaveSearch
          sourcePage="/alerts/"
          alertKind="market_update"
          assetClass="residential"
          criteria="A free market update for this area, using active listings only."
          buttonLabel="Get the area update"
        />
      </section>
    </main>
  );
}
