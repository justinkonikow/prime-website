import { seoMetadata, SeoPage } from '../../components/SeoPage';
import { SubmarketPage, submarketMetadata } from '../../components/SubmarketPage';
import { pageMeta } from '../../components/seo';
import { dynamicPages } from '../../lib/seo-catalog.mjs';
import { isNewSubmarketPath, submarketStaticParams } from '../../lib/submarkets.mjs';

export const dynamicParams = false;
export const revalidate = 60;

const dedicatedLandings = new Set(['farms', 'commercial', 'waterfront']);

export function generateStaticParams() {
  const existing = dynamicPages(1)
    .filter(page => !dedicatedLandings.has(page.segments[0]))
    .map(page => ({ community: page.segments[0] }));
  const extra = submarketStaticParams(1).map(segments => ({ community: segments[0] }));
  const seen = new Set(existing.map(item => item.community));
  return [...existing, ...extra.filter(item => !seen.has(item.community))];
}

export async function generateMetadata({ params }: { params: Promise<{ community: string }> }) {
  const { community } = await params;
  const path = '/' + community + '/';
  const submarket = submarketMetadata(path);
  if (submarket) return pageMeta(submarket.title, submarket.description, submarket.path, true);
  return seoMetadata(path);
}

export default async function Page({ params }: { params: Promise<{ community: string }> }) {
  const { community } = await params;
  const path = '/' + community + '/';
  if (isNewSubmarketPath(path)) return <SubmarketPage path={path} />;
  return <SeoPage path={path} />;
}
