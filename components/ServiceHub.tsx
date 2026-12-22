import Link from 'next/link';
import { SpecialistInquiry } from './SpecialistInquiry';
import { allPages } from '../lib/seo-catalog.mjs';
import { humanPathLabel } from '../lib/path-label.mjs';

type HubPage = {
  path: string;
  h1: string;
  description?: string;
  related?: string[];
};

const NEXT = 'A PRIME specialist reviews your request and follows up within one business day.';

function cards(links: string[]) {
  return (
    <ul className="hub-cards">
      {links.map(href => (
        <li key={href}>
          <Link href={href}>{humanPathLabel(href)}</Link>
        </li>
      ))}
    </ul>
  );
}

export function ServiceHub({ page }: { page: HubPage }) {
  const path = page.path;
  const related = Array.isArray(page.related) ? page.related : [];
  if (path === '/commercial/guides/') {
    const guides = allPages().filter(item => item.path.startsWith('/commercial/guides/') && item.path !== '/commercial/guides/');
    return (
      <main className="page service-hub">
        <p className="hc-kicker">Commercial</p>
        <h1>Commercial guides</h1>
        <p>Short guides for selling, buying, leasing, and placing commercial property in Southwestern Ontario.</p>
        <ul className="hub-cards">
          {guides.map(guide => (
            <li key={guide.path}>
              <Link href={guide.path}>
                <strong>{guide.h1}</strong>
                <span>{guide.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    );
  }
  if (path === '/commercial/properties/') {
    return (
      <main className="page service-hub">
        <p className="hc-kicker">Commercial</p>
        <h1>Commercial property, on this site</h1>
        <p>Search stays on PRIME. Tell a commercial specialist the asset class, the use, and the area, including off-market and private opportunities that are not on the public feed.</p>
        <h2>Asset classes</h2>
        <ul className="hub-cards">
          <li><Link href="/commercial/">Retail, industrial, and office</Link></li>
          <li><Link href="/london/commercial/">London commercial</Link></li>
          <li><Link href="/investing/">Multi-family and income property</Link></li>
          <li><Link href="/commercial/sell/">Sell commercial property</Link></li>
        </ul>
        <h2>Off-market and private deals</h2>
        <p>Some commercial opportunities never reach a public listing. Share what you are buying, selling, or leasing and a PRIME commercial specialist follows up directly.</p>
        <SpecialistInquiry sourcePage="/commercial/properties/" assetClass="commercial" heading="Talk with a commercial specialist" showAgreement submitLabel="Send to a commercial specialist" />
        <p className="what-next">{NEXT}</p>
        {related.length ? <nav aria-label="Related commercial pages">{cards(related)}</nav> : null}
      </main>
    );
  }
  if (path === '/commercial/sell/') {
    return (
      <main className="page service-hub">
        <p className="hc-kicker">Commercial</p>
        <h1>Sell commercial property with PRIME</h1>
        <p>A commercial sale starts with the use, the income, and who should see it. PRIME prepares the story, the numbers, and the outreach with an in-house media team.</p>
        <ul className="platform-points">
          <li><h2>Pricing</h2><p>Income, leases, and location set the number. A specialist walks through them with you.</p></li>
          <li><h2>Reach</h2><p>Buyers, tenants, and investors are approached directly, not left to a generic listing.</p></li>
          <li><h2>Specialists</h2><p>Retail, industrial, office, multi-family, and development sites stay with people who work those assets.</p></li>
        </ul>
        <h2>Areas</h2>
        {cards(related)}
        <SpecialistInquiry sourcePage="/commercial/sell/" assetClass="commercial" heading="Talk with a commercial specialist" showAgreement submitLabel="Send to a commercial specialist" />
        <p className="what-next">{NEXT}</p>
      </main>
    );
  }
  return (
    <main className="page service-hub">
      <p className="hc-kicker">Residential</p>
      <h1>Homes for sale in Southwestern Ontario</h1>
      <p>Start with a community, then ask a PRIME specialist to watch the search or talk through a home you already have in mind.</p>
      <p><Link className="button" href="/listings/">Search homes</Link></p>
      <h2>Communities</h2>
      {cards(related)}
      <SpecialistInquiry sourcePage="/residential/" assetClass="residential" heading="Talk with a residential specialist" showAgreement />
      <p className="what-next">{NEXT}</p>
    </main>
  );
}
