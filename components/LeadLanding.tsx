import Link from 'next/link';
import { SpecialistInquiry } from './SpecialistInquiry';
import { leadPageByPath } from '../lib/lead-pages.mjs';

type LeadSection = { heading: string; body: string };
type LeadFaq = { q: string; a: string };
type LeadLink = { href: string; label: string };
type LeadPage = {
  path: string;
  kicker: string;
  title: string;
  lede: string;
  image: string;
  imageAlt: string;
  assetClass: string;
  area: string;
  formHeading: string;
  sections: LeadSection[];
  faqs: LeadFaq[];
  links: LeadLink[];
};

export function LeadLanding({ path }: { path: string }) {
  const page = leadPageByPath(path) as LeadPage | null;
  if (!page) return null;
  return (
    <main className="page lead-landing">
      <p className="hc-kicker">{page.kicker}</p>
      <h1>{page.title}</h1>
      <p className="lead-landing-lede">{page.lede}</p>
      <figure className="lead-landing-photo">
        <img src={page.image} alt={page.imageAlt} />
      </figure>
      <div className="lead-landing-copy">
        {page.sections.map(section => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
          </section>
        ))}
      </div>
      {page.links.length ? (
        <nav className="lead-landing-links" aria-label="Related pages">
          {page.links.map(link => (
            <Link key={link.href} href={link.href}>{link.label}</Link>
          ))}
        </nav>
      ) : null}
      <section className="lead-landing-faq" aria-labelledby="lead-faq-heading">
        <h2 id="lead-faq-heading">Questions buyers and owners ask</h2>
        {page.faqs.map(item => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </section>
      <section className="lead-landing-form" id="inquiry">
        <SpecialistInquiry
          sourcePage={page.path}
          assetClass={page.assetClass}
          area={page.area}
          heading={page.formHeading}
          showAgreement
          submitLabel={page.path.startsWith('/new-development/') ? 'Request project details' : page.path.startsWith('/commercial/') ? 'Send to a commercial specialist' : undefined}
        />
      </section>
    </main>
  );
}
