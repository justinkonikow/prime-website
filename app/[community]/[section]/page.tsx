import { seoMetadata, SeoPage } from '../../../components/SeoPage';
import { pilotFor } from '../../../components/pilots/registry';
import { dynamicPages } from '../../../lib/seo-catalog.mjs';

export const dynamicParams = false;
export const revalidate = 60;

export function generateStaticParams() {
  return dynamicPages(2).map(page => ({ community: page.segments[0], section: page.segments[1] }));
}

export async function generateMetadata({ params }: { params: Promise<{ community: string; section: string }> }) {
  const { community, section } = await params;
  return seoMetadata('/' + community + '/' + section + '/');
}

export default async function Page({ params }: { params: Promise<{ community: string; section: string }> }) {
  const { community, section } = await params;
  const path = '/' + community + '/' + section + '/';
  const Pilot = pilotFor(path);
  if (Pilot) return <Pilot />;
  return <SeoPage path={path} />;
}
