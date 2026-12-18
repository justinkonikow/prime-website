import { sitemapIds } from '../../lib/seo-catalog.mjs';

export function GET() {
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapIds().map(id => `<sitemap><loc>https://www.primebrokerage.ca/sitemap/${id}.xml</loc><lastmod>2026-12-08</lastmod></sitemap>`).join('\n')}
</sitemapindex>
`;
  return new Response(body, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}
