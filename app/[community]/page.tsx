import { seoMetadata, SeoPage } from '../../components/SeoPage';
import { dynamicPages } from '../../lib/seo-catalog.mjs';

export const dynamicParams = false;

export function generateStaticParams() {
  return dynamicPages(1).map(page => ({ community: page.segments[0] }));
}

export async function generateMetadata({ params }: { params: Promise<{ community: string }> }) {
  const { community } = await params;
  return seoMetadata('/' + community + '/');
}

export default async function Page({ params }: { params: Promise<{ community: string }> }) {
  const { community } = await params;
  return <SeoPage path={'/' + community + '/'} />;
}
