import type { MetadataRoute } from 'next';
import { sitemapEntries, sitemapIds } from '../lib/seo-catalog.mjs';
import { qualifiedAssetPaths } from '../lib/asset-qualify.mjs';
import { AGENTS } from '../lib/roster.mjs';

export async function generateSitemaps() {
  return sitemapIds().map(id => ({ id }));
}

export default async function sitemap({ id }: { id: string }): Promise<MetadataRoute.Sitemap> {
  const paths = [...sitemapEntries(id)];
  if (id === 'communities') {
    for (const path of await qualifiedAssetPaths()) {
      if (!paths.includes(path)) paths.push(path);
    }
  }
  if (id === 'agents') {
    for (const agent of AGENTS) paths.push('/agents/' + agent.slug + '/');
  }
  return paths.map(path => ({
    url: 'https://www.primebrokerage.ca' + (path === '/' ? '/' : path),
    lastModified: '2026-12-08',
    changeFrequency: 'weekly' as const,
    priority: path === '/' ? 1 : 0.6,
  }));
}
