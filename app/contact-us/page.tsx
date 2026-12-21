import { pageMeta } from '../../components/seo';
import { LeadForm } from '../../components/LeadForm';
import { FormProof } from '../../components/FormProof';

export const metadata = pageMeta(
  'Contact PRIME Real Estate',
  'Tell us where you’re looking, what you’re selling, or which property caught your eye.',
  '/contact-us/',
);

export default function ContactPage() {
  return (
    <main className="page narrow form-page lead-page">
      <h1>Talk to PRIME.</h1>
      <p>Tell us where you’re looking, what you’re selling, or which property caught your eye.</p>
      <LeadForm sourcePage="/contact-us/" />
      <FormProof />
      <p className="contact-reach"><a href="tel:+15194739992">519-473-9992</a></p>
      <p className="contact-reach"><a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>
    </main>
  );
}
