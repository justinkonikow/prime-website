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
      <p>Browse homes and connect with a local agent. Some communities appear under their wider municipality in the listing feed.</p>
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
