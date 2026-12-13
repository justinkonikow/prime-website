import { pageMeta } from '../../components/seo';
import { LeadForm } from '../../components/LeadForm';

export const metadata = pageMeta('Investing | PRIME Real Estate', 'Request a conversation about an investment property with PRIME.', '/investing');

export default function InvestingPage() {
  return (
    <main className="page narrow">
      <div className="eyebrow">Investing</div>
      <h1>Discuss your investment property goals.</h1>
      <p>Tell us the property type, area and timing you have in mind. This is a request for a conversation; PRIME will follow up to arrange a suitable time.</p>
      <LeadForm sourcePage="/investing" intent="invest" subject="Investment property appointment request" />
    </main>
  );
}
