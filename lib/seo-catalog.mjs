import pages from './seo-pages.json' with { type: 'json' };
import pathRedirects from './seo-redirects.json' with { type: 'json' };
import hostRedirects from './seo-hosts.json' with { type: 'json' };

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
  return env.PRIME_PUBLIC === '1' || env.GA_ENABLED === '1';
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

export function appRedirects() {
  return nextRedirects().filter(rule => rule.source !== '/listings/:slug');
}

export function lookupRedirect(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;
  const bare = value.split('?')[0].replace(/\/+$/, '') || '/';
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
    return ready.filter(page => page.group === 'A' || (page.group === 'F' && !['/listings/', '/new-development/', '/our-team/'].includes(page.path))).map(page => page.path);
  }
  if (id === 'communities') return ready.filter(page => page.group === 'C' || page.group === 'D').map(page => page.path);
  if (id === 'commercial') return ready.filter(page => page.group === 'B').map(page => page.path);
  if (id === 'guides') return ready.filter(page => page.group === 'E').map(page => page.path);
  if (id === 'new-development') return ready.filter(page => page.path === '/new-development/').map(page => page.path);
  if (id === 'listings') return ready.filter(page => page.path === '/listings/').map(page => page.path);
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
