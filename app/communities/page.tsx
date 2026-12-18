import Link from 'next/link';
import { pageMeta } from '../../components/seo';
import { allPages } from '../../lib/seo-catalog.mjs';
import { publishedAreaGroups } from '../../lib/area-directory.mjs';

export const metadata = pageMeta(
  'Southwestern Ontario Communities | PRIME Real Estate',
  'Browse homes and talk to a PRIME area specialist. Some communities appear under their wider municipality in the listing feed.',
  '/communities',
);

const FALLBACK_AREA_PHOTO = '/images/homepage/asset-residential.jpg';

function areaPhoto(path: string) {
  const value = path.toLowerCase();
  if (value.includes('byron')) return '/images/homepage/asset-luxury.jpg';
  if (value.includes('waterfront') || value.includes('bayfield') || value.includes('grand-bend')) return '/images/homepage/asset-recreational.jpg';
  if (value.includes('commercial')) return '/images/homepage/asset-commercial.jpg';
  if (value.includes('farm')) return '/images/homepage/asset-farms.jpg';
  return FALLBACK_AREA_PHOTO;
}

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
          {publishedAreaGroups().map((group: { name: string; pages: { path: string; label: string }[] }) => {
            const hub = group.pages.find(area => area.label === group.name);
            const rest = group.pages.filter(area => area !== hub);
            return (
            <div key={group.name}>
              <h3>{hub ? <Link href={hub.path}>{group.name}</Link> : group.name}</h3>
              <ul>
                {rest.map(area => (
                  <li key={area.path}><Link href={area.path}>{area.label}</Link></li>
                ))}
              </ul>
            </div>
            );
          })}
        </details>
      </nav>
      <div className="start-areas community-cards">
        <ul>
          {allPages().filter(page => page.pageType === 'Community hub').filter((page, index, list) => list.findIndex(item => item.communityName === page.communityName) === index).map(page => (
            <li key={page.path}>
              <Link href={page.path}>
                <img src={areaPhoto(page.path)} alt="" />
                <strong>{page.communityName}</strong>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
