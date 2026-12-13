import { notFound, permanentRedirect } from 'next/navigation';
import { lookupRedirect } from '../../../lib/seo-catalog.mjs';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const target = lookupRedirect('/communities/' + slug);
  if (!target) notFound();
  permanentRedirect(target);
}
