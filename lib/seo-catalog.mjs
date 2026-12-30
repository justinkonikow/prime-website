import pages from './seo-pages.json' with { type: 'json' };
import pathRedirects from './seo-redirects.json' with { type: 'json' };
import hostRedirects from './seo-hosts.json' with { type: 'json' };
import { approvedHostRedirect, approvedPathRedirect, isGonePath, isKeepPath, isLiveAgentPath } from './approved-redirects.mjs';
import { newSubmarketPaths } from './submarkets.mjs';
import { wave13Redirect, wave13RedirectRules } from './wave13-redirects.mjs';

export const SITE = 'https://www.primebrokerage.ca';
export const GA_ID = 'G-VJ35R91YHD';

const byPath = new Map(pages.map(page => [page.path, page]));

export function allPages() {
  return pages;
}

export function pageByPath(value) {
  const path = canonicalPath(value);
  return path ? byPath.get(path) || null : null;
}

export function canonicalPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;
  const bare = value.split('?')[0].replace(/\/+$/, '') || '/';
  return bare === '/' ? '/' : bare + '/';
}

export function dynamicPages(depth) {
  return pages.filter(page => page.handler === 'dynamic' && page.segments.length === depth);
}

export function projectPages() {
  return pages.filter(page => page.handler === 'project');
}

export function rootFallbacks() {
  return pages.filter(page => page.fallback).map(page => page.requestedPath);
}

export function analyticsEnabled(env = process.env) {
  return env.PRIME_PUBLIC === '1';
}

export function previewAnalyticsEnabled(env = process.env) {
  return env.GA_DEBUG_PREVIEW === '1';
}

export function publiclyIndexable(value, env = process.env) {
  if (env.PRIME_PUBLIC !== '1') return false;
  const path = canonicalPath(value) || '';
  if (path.startsWith('/sold') || path.startsWith('/api/') || path.startsWith('/account')) return false;
  if (path.startsWith('/listings/') && path !== '/listings/') return false;
  if (path.startsWith('/new-development/') && path !== '/new-development/') return false;
  const page = pageByPath(path);
  if (page) return page.copyApproved === true && page.priority !== 'HOLD';
  return true;
}

function relativeDestination(destination) {
  if (typeof destination !== 'string' || !destination) return '/';
  if (destination.startsWith('/')) return destination;
  try { return new URL(destination).pathname; }
  catch { return '/'; }
}

export function nextRedirects() {
  return pathRedirects.map(rule => ({
    source: rule.source,
    destination: relativeDestination(rule.destination),
    permanent: true,
  }));
}

// The legacy catch-all must not swallow IDX listing keys. Address-style
// slugs still fold back to search. Exact mapped paths are handled first.
export function isPublicListingKey(slug) {
  return /^[A-Za-z0-9]{5,40}$/.test(slug) || /^[A-Za-z0-9]{2,20}-[A-Za-z0-9]{2,20}$/.test(slug);
}

export const MOVED_AREA_REDIRECTS = [
  ['/areas', '/communities/'],
  ['/areas/grand-bend-homes', '/grand-bend/residential/'],
  ['/areas/bayfield-homes', '/bayfield/residential/'],
  ['/areas/london-commercial', '/london/commercial/'],
  ['/areas/byron', '/london/byron/'],
  ['/communities/byron', '/london/byron/'],
  ['/areas/goderich-waterfront', '/goderich/waterfront/'],
  ['/areas/lake-huron-waterfront', '/waterfront/'],
  ['/areas/huron-county-farms', '/huron-county/farms/'],
  ['/areas/south-huron-farms', '/south-huron/farms/'],
];

const LISTING_TRY = new Set([
  '/listings/10224-lakeview-avenue',
  '/listings/134-lake-margaret-trail',
  '/listings/49-gill-road',
  '/listings/558-crumlin-sideroad',
]);

export function listingAreaFallback(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;
  const bare = value.split('?')[0].replace(/\/+$/, '') || '/';
  if (!LISTING_TRY.has(bare)) return null;
  return wave13Redirect(bare) || approvedPathRedirect(bare) || null;
}

export function appRedirects() {
  const wave13 = wave13RedirectRules().map(rule => ({ source: rule.source, destination: rule.destination, statusCode: 301 }));
  const moved = MOVED_AREA_REDIRECTS.map(([source, destination]) => ({ source, destination, statusCode: 301 }));
  const aliases = [
    { source: '/terms', destination: '/vow-terms/', statusCode: 301 },
    { source: '/resources', destination: '/blog/', statusCode: 301 },
    { source: '/buy', destination: '/buyers/', statusCode: 301 },
    { source: '/sell', destination: '/sellers/', statusCode: 301 },
  ];
  const approved = [];
  const seen = new Set(moved.map(rule => rule.source).concat(aliases.map(rule => rule.source)));
  for (const rule of nextRedirects()) {
    if (rule.source === '/listings/:slug' || seen.has(rule.source) || isKeepPath(rule.source) || isGonePath(rule.source) || isLiveAgentPath(rule.source)) continue;
    const destination = approvedPathRedirect(rule.source) || rule.destination;
    approved.push({ source: rule.source, destination, statusCode: 301 });
    seen.add(rule.source);
  }
  return wave13.concat(moved, aliases, approved);
}

export function lookupRedirect(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;
  const bare = value.split('?')[0].replace(/\/+$/, '') || '/';
  if (isGonePath(bare)) return null;
  const wave13 = wave13Redirect(bare);
  if (wave13) return wave13;
  if (isKeepPath(bare) || isLiveAgentPath(bare)) return null;
  const approved = approvedPathRedirect(value);
  if (approved) return approved;
  const moved = MOVED_AREA_REDIRECTS.find(([source]) => source === bare);
  if (moved) return moved[1];
  if (bare === '/terms') return '/vow-terms/';
  if (bare === '/resources') return '/blog/';
  if (bare === '/buy') return '/buyers/';
  if (bare === '/sell') return '/sellers/';
  const exact = pathRedirects.find(rule => rule.source === bare);
  if (exact) return relativeDestination(exact.destination);
  if (bare.startsWith('/listings/') && pathRedirects.some(rule => rule.source === '/listings/:slug')) {
    const slug = bare.slice('/listings/'.length);
    if (!slug || slug.includes('/')) return '/listings/';
    if (isPublicListingKey(slug)) return null;
    return '/listings/';
  }
  return null;
}

export function hostRedirectTarget(host, pathname, env = process.env) {
  if (!env || env.LAUNCH_HOST_REDIRECTS !== '1') return null;
  const name = String(host || '').split(':')[0].toLowerCase().replace(/^www\./, '');
  if (name !== 'commercial.primebrokerage.ca' && name !== 'longpointliving.ca') return null;
  const bare = String(pathname || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const approved = approvedHostRedirect(host, pathname);
  if (approved) return approved;
  const match = hostRedirects.find(rule => rule.host.replace(/^www\./, '') === name && rule.source === bare);
  if (match) return match.destination;
  return name === 'commercial.primebrokerage.ca' ? SITE + '/commercial/' : SITE + '/long-point/';
}

export function sitemapIds() {
  return ['core', 'communities', 'commercial', 'guides', 'new-development', 'listings', 'agents'];
}

export function sitemapEntries(id) {
  const ready = pages.filter(page => page.copyApproved && page.priority !== 'HOLD');
  if (id === 'core') {
    const paths = ready.filter(page => page.group === 'A' || (page.group === 'F' && !['/listings/', '/new-development/', '/our-team/'].includes(page.path))).map(page => page.path);
    if (!paths.includes('/accreditations/')) paths.push('/accreditations/');
    return paths.filter(path => path !== '/find-an-agent/' && path !== '/residential/');
  }
  if (id === 'communities') {
    const paths = ready.filter(page => page.group === 'C' || page.group === 'D').map(page => page.path);
    for (const path of [
      '/london/',
      '/london/byron/',
      '/lambton-shores/',
      '/grand-bend/',
      '/huron-county/',
      '/bayfield/',
      '/goderich/waterfront/',
      '/long-point/',
      '/long-point/living-in-long-point/',
      '/long-point/bb-ranch-estates/',
      ...newSubmarketPaths(),
    ]) {
      if (!paths.includes(path)) paths.push(path);
    }
    return paths;
  }
  if (id === 'commercial') return ready.filter(page => page.group === 'B').map(page => page.path);
  if (id === 'guides') return ready.filter(page => page.group === 'E').map(page => page.path);
  if (id === 'new-development') return ready.filter(page => page.path === '/new-development/').map(page => page.path);
  if (id === 'listings') {
    const paths = ready.filter(page => page.path === '/listings/').map(page => page.path);
    if (!paths.includes('/featured-listings/')) paths.push('/featured-listings/');
    return paths;
  }
  if (id === 'agents') return ready.filter(page => page.path === '/our-team/').map(page => page.path);
  return [];
}

export function pageJsonLd(page) {
  const graph = [{
    '@type': page.showModules ? 'CollectionPage' : 'WebPage',
    '@id': SITE + page.path + '#webpage',
    url: SITE + page.path,
    name: page.h1,
    isPartOf: { '@id': SITE + '/#website' },
    publisher: { '@id': SITE + '/#organization' },
    breadcrumb: { '@id': SITE + page.path + '#breadcrumb' },
  }];
  if (page.communityName) {
    const place = {
      '@type': 'Place',
      '@id': SITE + '/' + page.community + '/#place',
      name: page.communityName + ', Ontario',
    };
    if (page.containedIn) place.containedInPlace = { '@type': 'AdministrativeArea', name: page.containedIn };
    graph[0].about = { '@id': place['@id'] };
    graph.push(place);
  }
  graph.push({
    '@type': 'BreadcrumbList',
    '@id': SITE + page.path + '#breadcrumb',
    itemListElement: page.breadcrumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: SITE + crumb.path,
    })),
  });
  return { '@context': 'https://schema.org', '@graph': graph };
}
