import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { allPages } from '../../lib/seo-catalog.mjs';
import { publishedAreaGroups } from '../../lib/area-directory.mjs';

export const metadata = pageMeta(
  'Southwestern Ontario Communities | PRIME Real Estate',
  'Browse homes and talk to a PRIME area specialist. Some communities appear under their wider municipality in the listing feed.',
  '/communities',
);

export default function CommunitiesPage() {
  return (
    <main className="page">
      <div className="eyebrow">Local experts, broad reach</div>
      <h1>Explore Southwestern Ontario.</h1>
      <p>Browse homes and talk to a PRIME area specialist. Some communities appear under their wider municipality.</p>
      <nav className="area-types" aria-label="Featured areas">
        <h2>Start with an area</h2>
        <ul>
          <li><Link href="/london/byron/">Byron, London</Link></li>
          <li><Link href="/waterfront/">Waterfront</Link></li>
          <li><Link href="/grand-bend/residential/">Grand Bend homes</Link></li>
          <li><Link href="/bayfield/residential/">Bayfield homes</Link></li>
          <li><Link href="/london/commercial/">London commercial</Link></li>
          <li><Link href="/goderich/waterfront/">Goderich waterfront</Link></li>
        </ul>
        <details>
          <summary>See all areas</summary>
          {publishedAreaGroups().map((group: { name: string; pages: { path: string; label: string }[] }) => (
            <div key={group.name}>
              <h3>{group.name}</h3>
              <ul>
                {group.pages.map(area => (
                  <li key={area.path}><Link href={area.path}>{area.label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </details>
      </nav>
      <div className="listing-grid">
        {allPages().filter(page => page.pageType === 'Community hub').map(page => (
          <Link className="notice" key={page.path} href={page.path}>
            <h2>{page.communityName}</h2>
            <p>Explore properties →</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
