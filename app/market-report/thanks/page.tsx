import { pageMeta } from '../../../components/seo';
import { ThanksLead } from '../../../components/MetaPixel';

export const metadata = pageMeta(
  'Your free Ontario report | PRIME Real Estate Brokerage',
  'Download Buy, Sell or Wait? The Free Ontario Real Estate Report.',
  '/market-report/thanks/',
  false,
);

export default async function MarketReportThanksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const raw = Array.isArray(query.event_id) ? query.event_id[0] : query.event_id;
  const eventId = String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  return (
    <main className="market-report-thanks">
      <ThanksLead eventId={eventId} />
      <div className="mr-wrap mr-thanks-card">
        <p className="mr-eyebrow">PRIME Insiders</p>
        <h1>Check your inbox</h1>
        <p>One step left. Open the email we just sent and confirm your address. Then we'll send your report.</p>
        <p>Don't see it? Check your spam or promotions folder.</p>
        <a className="btn btn--primary mr-download" href="/market-report/latest.pdf">Download the free report</a>
        <p className="mr-fine">Buy, Sell or Wait? The Free Ontario Real Estate Report. Edition 1.</p>
      </div>
    </main>
  );
}
