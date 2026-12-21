import { seoMetadata, SeoPage } from '../../components/SeoPage';
import { dynamicPages } from '../../lib/seo-catalog.mjs';

export const dynamicParams = false;
export const revalidate = 60;

const dedicatedLandings = new Set(['farms', 'commercial', 'waterfront']);

export function generateStaticParams() {
  return dynamicPages(1)
    .filter(page => !dedicatedLandings.has(page.segments[0]))
    .map(page => ({ community: page.segments[0] }));
}

export async function generateMetadata({ params }: { params: Promise<{ community: string }> }) {
  const { community } = await params;
  return seoMetadata('/' + community + '/');
}

export default async function Page({ params }: { params: Promise<{ community: string }> }) {
  const { community } = await params;
  return <SeoPage path={'/' + community + '/'} />;
}
