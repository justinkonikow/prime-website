import { seoMetadata, SeoPage } from '../../../components/SeoPage';
import { SubmarketPage, submarketMetadata } from '../../../components/SubmarketPage';
import { pageMeta } from '../../../components/seo';
import { pilotFor } from '../../../components/pilots/registry';
import { dynamicPages } from '../../../lib/seo-catalog.mjs';
import { isNewSubmarketPath, submarketStaticParams } from '../../../lib/submarkets.mjs';

export const dynamicParams = false;
export const revalidate = 60;

export function generateStaticParams() {
  const existing = dynamicPages(2).map(page => ({ community: page.segments[0], section: page.segments[1] }));
  const extra = submarketStaticParams(2).map(segments => ({ community: segments[0], section: segments[1] }));
  const seen = new Set(existing.map(item => item.community + '/' + item.section));
  return [...existing, ...extra.filter(item => !seen.has(item.community + '/' + item.section))];
}

export async function generateMetadata({ params }: { params: Promise<{ community: string; section: string }> }) {
  const { community, section } = await params;
  const path = '/' + community + '/' + section + '/';
  const submarket = submarketMetadata(path);
  if (submarket) return pageMeta(submarket.title, submarket.description, submarket.path, true);
  return seoMetadata(path);
}

export default async function Page({ params }: { params: Promise<{ community: string; section: string }> }) {
  const { community, section } = await params;
  const path = '/' + community + '/' + section + '/';
  if (isNewSubmarketPath(path)) return <SubmarketPage path={path} />;
  const Pilot = pilotFor(path);
  if (Pilot) return <Pilot />;
  return <SeoPage path={path} />;
}
