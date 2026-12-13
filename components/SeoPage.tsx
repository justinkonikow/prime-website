import { notFound } from 'next/navigation';
import { pageMeta } from './seo';
import { pageByPath } from '../lib/seo-catalog.mjs';
import { renderSeoPageHtml } from '../lib/seo-render.mjs';
import { CommunityPilot } from './CommunityPilot';

export function seoMetadata(path: string) {
  const page = pageByPath(path);
  if (!page) return {};
  return pageMeta(page.title, page.description, page.path, Boolean(page.copyApproved) && page.priority !== 'HOLD');
}

export function SeoPage({ path }: { path: string }) {
  const page = pageByPath(path);
  if (!page) notFound();
  if (page.pageTemplate === 'community_hub' || page.pageTemplate === 'community_asset') {
    return <CommunityPilot page={page} />;
  }
  return <div dangerouslySetInnerHTML={{ __html: renderSeoPageHtml(page) }} />;
}
