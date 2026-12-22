import { notFound, permanentRedirect } from 'next/navigation';
import { seoMetadata } from '../../../components/SeoPage';
import { lookupRedirect } from '../../../lib/seo-catalog.mjs';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const target = lookupRedirect('/communities/' + slug);
  if (!target) return {};
  return seoMetadata(target);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const target = lookupRedirect('/communities/' + slug);
  if (!target) notFound();
  permanentRedirect(target);
}
