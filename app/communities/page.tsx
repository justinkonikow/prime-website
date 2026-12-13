import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { allPages } from '../../lib/seo-catalog.mjs';

export const metadata = pageMeta(
  'Southwestern Ontario Communities | PRIME Real Estate',
  'Browse homes and connect with a local agent. Some communities appear under their wider municipality in the listing feed.',
  '/communities',
);

export default function CommunitiesPage() {
  return (
    <main className="page">
      <div className="eyebrow">Local experts, broad reach</div>
      <h1>Explore Southwestern Ontario.</h1>
      <p>Browse homes and connect with a local agent. Some communities appear under their wider municipality.</p>
      <nav className="area-types" aria-label="Featured areas">
        <h2>Start with an area</h2>
        <ul>
          <li><Link href="/areas/byron/">Byron, London</Link></li>
          <li><Link href="/areas/lake-huron-waterfront/">Lake Huron waterfront</Link></li>
          <li><Link href="/areas/huron-county-farms/">Huron County farms</Link></li>
          <li><Link href="/areas/grand-bend-homes/">Grand Bend homes and cottages</Link></li>
          <li><Link href="/areas/bayfield-homes/">Bayfield homes</Link></li>
          <li><Link href="/areas/south-huron-farms/">Exeter and South Huron farms</Link></li>
          <li><Link href="/areas/london-commercial/">London commercial</Link></li>
          <li><Link href="/areas/goderich-waterfront/">Goderich waterfront</Link></li>
        </ul>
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
