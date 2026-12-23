import { pageMeta } from '../../components/seo';
import { LeadForm } from '../../components/LeadForm';
import { WEBSITE_PHONE_DISPLAY, WEBSITE_PHONE_TEL } from '../../lib/site-config';

export const metadata = pageMeta(
  'Contact PRIME Real Estate',
  'Tell us where you’re looking, what you’re selling, or which property caught your eye.',
  '/contact-us/',
);

export default function ContactPage() {
  return (
    <main className="page narrow form-page lead-page">
      <h1>Talk to PRIME.</h1>
      <p>Tell us where you are looking, what you are selling, or which property caught your eye.</p>
      <div className="contact-summary">
        <p><a href={'tel:' + WEBSITE_PHONE_TEL}>Call {WEBSITE_PHONE_DISPLAY}</a></p>
        <p><a href={'sms:' + WEBSITE_PHONE_TEL}>Text PRIME</a></p>
        <p><a href="mailto:info@primebrokerage.ca">Email info@primebrokerage.ca</a></p>
        <p>302-200 Villagewalk Boulevard, London, ON N5X 0A6</p>
        <p>Serving Southwestern Ontario</p>
      </div>
      <p className="contact-consult" id="consult">
        <a className="button" href={'tel:' + WEBSITE_PHONE_TEL}>Book a 15-minute call</a>
      </p>
      <LeadForm sourcePage="/contact-us/" />
    </main>
  );
}
