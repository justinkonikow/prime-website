import Link from 'next/link';
import { SpecialistInquiry } from './SpecialistInquiry';
import { JsonLd } from './JsonLd';
import { leadPageByPath } from '../lib/lead-pages.mjs';
import { breadcrumbJsonLd } from '../lib/structured-data.mjs';
import { Wave4Hero } from './Wave4Hero';
import { EditorialGuide } from './EditorialGuide';

const LONG_POINT_GUIDES = new Set(['/long-point/bb-ranch-estates/', '/long-point/living-in-long-point/']);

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
  const longPointGuide = LONG_POINT_GUIDES.has(page.path);
  return (
    <main className="lead-landing">
      {longPointGuide ? (
        <JsonLd data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Communities', path: '/communities/' },
          { name: 'Long Point', path: '/long-point/' },
          { name: page.title, path: page.path },
        ], page.path)} />
      ) : null}
      <Wave4Hero
        image={page.image}
        imageAlt={page.imageAlt}
        kicker={page.kicker}
        title={page.title}
        lede={page.lede}
        primaryHref="#inquiry"
        primaryLabel={page.formHeading}
        secondaryHref="/communities/"
        secondaryLabel="Browse communities"
      />
      <div className="page">
      <nav className="wave4-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true"> / </span>
        <span>{page.title}</span>
      </nav>
      <EditorialGuide
        place={page.area || page.title}
        lifestyle={page.lede}
        schools={'Confirm local services and school boundaries for ' + (page.area || 'this area') + ' with the official provider before you decide.'}
        commute={'Ask a specialist how ' + (page.area || 'this area') + ' fits the trips that matter for this property.'}
      />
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
          submitLabel={page.path.startsWith('/new-development/') ? 'Request project details' : page.path.startsWith('/commercial/') ? 'Send to a commercial specialist' : longPointGuide ? 'Connect with a local specialist' : undefined}
        />
      </section>
      </div>
    </main>
  );
}
