import { seoMetadata, SeoPage } from '../../../../components/SeoPage';
import { dynamicPages } from '../../../../lib/seo-catalog.mjs';

export const dynamicParams = false;
export const revalidate = 60;

export function generateStaticParams() {
  return dynamicPages(3).map(page => ({
    community: page.segments[0], section: page.segments[1], leaf: page.segments[2],
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ community: string; section: string; leaf: string }> }) {
  const { community, section, leaf } = await params;
  return seoMetadata('/' + community + '/' + section + '/' + leaf + '/');
}

export default async function Page({ params }: { params: Promise<{ community: string; section: string; leaf: string }> }) {
  const { community, section, leaf } = await params;
  return <SeoPage path={'/' + community + '/' + section + '/' + leaf + '/'} />;
}
