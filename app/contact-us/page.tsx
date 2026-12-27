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
    <main className="page form-page lead-page contact-page contact-luxury">
      <section className="contact-hero" aria-labelledby="contact-heading">
        <img src="/images/areas/area-london.jpg" alt="Downtown London streetscape photographed by PRIME Media" />
        <div className="contact-hero-copy">
          <div className="eyebrow">Contact</div>
          <h1 id="contact-heading">Talk to PRIME.</h1>
          <p>Tell us where you are looking, what you are selling, or which property caught your eye.</p>
          <p className="contact-consult" id="consult">
            <a className="button" href={'tel:' + WEBSITE_PHONE_TEL}>Book a 15-minute call</a>
          </p>
        </div>
      </section>
      <section className="contact-direct" aria-label="Direct contact">
        <a href={'tel:' + WEBSITE_PHONE_TEL}>
          <span>Call</span>
          <strong>{WEBSITE_PHONE_DISPLAY}</strong>
        </a>
        <a href={'sms:' + WEBSITE_PHONE_TEL}>
          <span>Text</span>
          <strong>Text PRIME</strong>
        </a>
        <a href="mailto:info@primebrokerage.ca">
          <span>Email</span>
          <strong>info@primebrokerage.ca</strong>
        </a>
      </section>
      <div className="contact-layout">
        <section className="contact-inquiry">
          <h2>Send a note</h2>
          <p>A PRIME specialist reviews your request and follows up within one business day.</p>
          <LeadForm sourcePage="/contact-us/" />
        </section>
        <aside className="contact-hq" aria-labelledby="contact-hq-heading">
          <div className="eyebrow">London headquarters</div>
          <h2 id="contact-hq-heading">PRIME Real Estate Brokerage</h2>
          <p>302-200 Villagewalk Boulevard, London, ON N5X 0A6</p>
          <p>Office visits by appointment. Call or text to arrange a time.</p>
          <iframe
            className="contact-office-map"
            title="Map of the PRIME brokerage office at 302-200 Villagewalk Boulevard, London"
            src="https://www.openstreetmap.org/export/embed.html?bbox=-81.292%2C43.026%2C-81.264%2C43.044&amp;layer=mapnik&amp;marker=43.0345%2C-81.2782"
            loading="eager"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <p><a href={'tel:' + WEBSITE_PHONE_TEL}>Call {WEBSITE_PHONE_DISPLAY}</a></p>
          <p><a href={'sms:' + WEBSITE_PHONE_TEL}>Text PRIME</a></p>
          <p><a href="mailto:info@primebrokerage.ca">Email info@primebrokerage.ca</a></p>
          <p>Serving Southwestern Ontario</p>
        </aside>
      </div>
    </main>
  );
}
