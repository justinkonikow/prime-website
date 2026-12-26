import { seoMetadata, SeoPage } from '../../../components/SeoPage';
import { projectPages } from '../../../lib/seo-catalog.mjs';

export const dynamicParams = false;

export function generateStaticParams() {
  return projectPages().map(page => ({ slug: page.segments[1] }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return seoMetadata('/new-development/' + slug + '/');
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <SeoPage path={'/new-development/' + slug + '/'} />;
}
