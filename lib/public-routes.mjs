import { ARTICLE_SLUGS } from './legacy-redirects.mjs';
import { allPages, sitemapEntries, sitemapIds } from './seo-catalog.mjs';
import { newSubmarketPaths } from './submarkets.mjs';
import { AGENTS } from './roster.mjs';

export const STATIC_PATHS = [
  '/', '/listings', '/sold', '/agents', '/contact', '/about', '/privacy',
  '/buyers', '/sellers', '/commercial', '/farms', '/investing', '/new-development',
  '/luxury', '/estates', '/waterfront', '/recreational',
  '/communities', '/blog', '/join', '/home-valuation', '/market-insights', '/find-an-agent',
];

function bare(path) {
  return path === '/' ? '/' : path.replace(/\/+$/, '');
}

export function indexablePaths() {
  const paths = new Set();
  for (const id of sitemapIds()) {
    for (const path of sitemapEntries(id)) paths.add(bare(path));
  }
  for (const slug of ARTICLE_SLUGS) paths.add('/blog/' + slug);
  paths.add('/blog');
  paths.delete('/sold');
  return [...paths];
}

export function sitePaths() {
  const paths = new Set(allPages().map(page => bare(page.path)));
  for (const slug of ARTICLE_SLUGS) paths.add('/blog/' + slug);
  paths.add('/blog');
  paths.add('/join');
  paths.add('/about');
  paths.add('/accreditations');
  paths.add('/sold');
  paths.add('/find-an-agent');
  paths.add('/agents');
  paths.add('/luxury');
  paths.add('/estates');
  paths.add('/our-team');
  for (const agent of AGENTS) {
    paths.add('/agents/' + agent.slug);
    paths.add('/our-team/' + agent.slug);
  }
  for (const path of newSubmarketPaths()) paths.add(bare(path));
  return [...paths];
}

export function robotsPolicy(env = process.env) {
  if (env.PRIME_PUBLIC !== '1') return { index: false, body: 'User-agent: *\nDisallow: /\n' };
  return {
    index: true,
    body: 'User-agent: *\nAllow: /\nDisallow: /account/\nDisallow: /api/\nDisallow: /sold\nDisallow: /market-report/thanks/\nDisallow: /market-report/latest.pdf\nDisallow: /*?utm_\nDisallow: /*?sid=\nSitemap: https://www.primebrokerage.ca/sitemap.xml\n',
  };
}
