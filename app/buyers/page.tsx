import { pageMeta } from '../../components/seo';
import { LeadForm } from '../../components/LeadForm';

export const metadata = pageMeta('Buying | PRIME Real Estate', 'Tell PRIME the area, home and timing you have in mind.', '/buyers');

export default function BuyersPage() {
  return (
    <main className="page narrow">
      <div className="eyebrow">Buyers</div>
      <h1>Buying in Southwestern Ontario.</h1>
      <p>Start with the trips you make every week, the space you need, and what a lender still has to confirm. PRIME can help organize the property questions. A website inquiry does not create a representation agreement.</p>
      <LeadForm sourcePage="/buyers" intent="buy" subject="Buyer inquiry" />
    </main>
  );
}
