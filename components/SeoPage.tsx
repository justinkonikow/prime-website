import { notFound } from 'next/navigation';
import { pageMeta } from './seo';
import { pageByPath, pageJsonLd } from '../lib/seo-catalog.mjs';
import { renderSeoPageHtml } from '../lib/seo-render.mjs';
import { CommunityPilot } from './CommunityPilot';
import { JsonLd } from './JsonLd';
import { assetPageCopy } from '../lib/asset-page-copy.mjs';
import { qualifiedAssetPaths } from '../lib/asset-qualify.mjs';

export function seoMetadata(path: string) {
  const page = pageByPath(path);
  if (!page) return {};
  const copy = page.pageTemplate === 'community_asset' ? assetPageCopy(page) : null;
  return pageMeta(copy?.title || page.title, copy?.description || page.description, page.path, Boolean(page.copyApproved) && page.priority !== 'HOLD');
}

export async function SeoPage({ path }: { path: string }) {
  const page = pageByPath(path);
  if (!page) notFound();
  if (page.pageTemplate === 'community_hub' || page.pageTemplate === 'community_asset') {
    const qualified = page.pageTemplate === 'community_hub' ? await qualifiedAssetPaths() : null;
    return (
      <>
        <JsonLd data={pageJsonLd(page)} />
        <CommunityPilot page={page} qualified={qualified} />
      </>
    );
  }
  return <div dangerouslySetInnerHTML={{ __html: renderSeoPageHtml(page) }} />;
}
