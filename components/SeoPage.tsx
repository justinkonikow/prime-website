import { notFound } from 'next/navigation';
import { pageMeta } from './seo';
import { pageByPath, pageJsonLd } from '../lib/seo-catalog.mjs';
import { renderSeoPageHtml } from '../lib/seo-render.mjs';
import { CommunityPilot } from './CommunityPilot';
import { visibleHeading } from '../lib/page-heading.mjs';
import { JsonLd } from './JsonLd';
import { qualifiedAssetPaths } from '../lib/asset-qualify.mjs';
import { ServiceHub } from './ServiceHub';
import { LeadLanding } from './LeadLanding';
import { leadPageByPath } from '../lib/lead-pages.mjs';

const SERVICE_PATHS = new Set(['/commercial/sell/', '/commercial/properties/', '/residential/']);

export function seoMetadata(path: string) {
  const page = pageByPath(path);
  if (!page) return {};
  return pageMeta(page.title, page.description, page.path, Boolean(page.copyApproved) && page.priority !== 'HOLD');
}

function communityJsonLd(page: { path?: string; title?: string; h1: string }) {
  const data = pageJsonLd(page) as { '@graph'?: Array<Record<string, unknown>> };
  const graph = data['@graph'];
  if (Array.isArray(graph) && graph[0]) graph[0].name = visibleHeading(page);
  return data;
}

export async function SeoPage({ path }: { path: string }) {
  const page = pageByPath(path);
  if (!page) notFound();
  if (leadPageByPath(path)) return <LeadLanding path={path} />;
  if (SERVICE_PATHS.has(path)) return <ServiceHub page={page} />;
  if (page.pageTemplate === 'community_hub' || page.pageTemplate === 'community_asset') {
    const qualified = page.pageTemplate === 'community_hub' ? await qualifiedAssetPaths() : null;
    return (
      <>
        <JsonLd data={communityJsonLd(page)} />
        <CommunityPilot page={page} qualified={qualified} />
      </>
    );
  }
  return <div dangerouslySetInnerHTML={{ __html: renderSeoPageHtml(page) }} />;
}
