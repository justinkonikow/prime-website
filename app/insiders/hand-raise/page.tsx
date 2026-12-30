import { pageMeta } from '../../../components/seo';
import { HandRaiseForm } from '../../../components/HandRaiseForm';

export const metadata = pageMeta(
  'Talk to the PRIME Team | PRIME Real Estate Brokerage',
  'Tell PRIME what you are planning and when.',
  '/insiders/hand-raise/',
  false,
);

export default function HandRaisePage() {
  return (
    <main className="hand-raise-page">
      <div className="hand-raise-wrap">
        <p className="hand-raise-band">PRIME INSIDERS</p>
        <HandRaiseForm />
        <p className="hand-raise-office">PRIME Real Estate Brokerage<br />200 Villagewalk Blvd, Suite 302, London, Ontario N6G 0W8<br /><a href="tel:+15194739992">519-473-9992</a> | <a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
      </div>
    </main>
  );
}
