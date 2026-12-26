import Link from 'next/link';
import { SpecialistInquiry } from './SpecialistInquiry';
import { Wave4Hero } from './Wave4Hero';
import { pageByPath } from '../lib/seo-catalog.mjs';
import { visibleHeading } from '../lib/page-heading.mjs';
import { humanPathLabel } from '../lib/path-label.mjs';
import { areaHero } from '../lib/area-heroes.mjs';

export function EditorialSeo({ path }: { path: string }) {
  const page = pageByPath(path);
  if (!page) return null;
  const hero = areaHero(page.community || 'london', 'residential');
  const image = path.includes('commercial')
    ? '/images/areas/area-london.jpg'
    : path.includes('bayfield') || path.includes('grand-bend')
      ? '/images/areas/area-grand-bend.jpg'
      : hero.src;
  const alt = path.includes('commercial')
    ? 'Downtown London streetscape photographed by PRIME Media'
    : hero.alt;
  return (
    <main className="editorial-seo">
      <Wave4Hero
        image={image}
        imageAlt={alt}
        kicker={page.communityName || 'PRIME guide'}
        title={visibleHeading(page)}
        lede={page.description}
        primaryHref="#area-alert"
        primaryLabel="Talk with a specialist"
        secondaryHref="/communities/"
        secondaryLabel="Browse communities"
      />
      <div className="page editorial-seo-body">
        <nav className="wave4-breadcrumb" aria-label="Breadcrumb">
          {(page.breadcrumbs || []).map((crumb: { name: string; path: string }, index: number, list: { name: string; path: string }[]) => (
            <span key={crumb.path}>
              {index < list.length - 1 ? <Link href={crumb.path}>{crumb.name}</Link> : <span>{crumb.name}</span>}
              {index < list.length - 1 ? <span aria-hidden="true"> / </span> : null}
            </span>
          ))}
        </nav>
        {page.body ? <p>{page.body}</p> : <p>Use this guide to prepare the questions that matter for the property, then ask a PRIME specialist to confirm the current details.</p>}
        <section className="editorial-guide-grid">
          <article>
            <h2>What to confirm first</h2>
            <p>Start with the use, the location, and the documents that support the asking details. A specialist can help you separate confirmed facts from items that still need a professional check.</p>
          </article>
          <article>
            <h2>How PRIME helps</h2>
            <p>Buyers and owners get a clear next step, whether that is a showing, a pricing conversation, or a specialist review of the property class.</p>
          </article>
        </section>
        {page.related?.length ? (
          <nav aria-label="Related">
            <h2>Related pages</h2>
            <ul className="platform-links">
              {page.related.map((href: string) => (
                <li key={href}><Link href={href}>{humanPathLabel(href)}</Link></li>
              ))}
            </ul>
          </nav>
        ) : null}
        <section id="area-alert">
          <SpecialistInquiry sourcePage={path} assetClass={page.assetClass === 'commercial' ? 'commercial' : 'residential'} area={page.communityName || ''} heading="Ask a PRIME specialist" showAgreement submitLabel="Send to a specialist" />
        </section>
      </div>
    </main>
  );
}
