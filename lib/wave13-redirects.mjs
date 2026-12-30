import { AGENTS } from './roster.mjs';

const ROSTER = new Set(AGENTS.map(agent => agent.slug));

// Top Search Console URLs that must keep their equity at launch.
// Destinations are live routes. MLS listing keys are intentionally absent.
export const WAVE13_REDIRECTS = {
  '/our-agents': '/our-team/',
  '/all-residential': '/listings/',
  '/residential': '/listings/',
  '/find-an-agent': '/our-team/',
  '/listings/landings-port-stanley': '/new-development/landings-port-stanley/',
  '/listings/landings-port-stanley-2': '/new-development/landings-port-stanley/',
  '/listings/south-of-main-beach-town-villas-grand-bend': '/new-development/south-of-main-grand-bend/',
  '/listings/wasko-lucan-townhomes-kent-villas': '/new-development/kent-villas-lucan/',
  '/listings/wasko-lucan-townhomes-kent-villas/4/cm': '/new-development/kent-villas-lucan/',
  '/listings/westwood-estates-subdivision': '/new-development/westwood-estates-parkhill/',
  '/listings/sunningdale-court': '/new-development/sunningdale-court/',
  '/listings/134-lake-margaret-trail': '/st-thomas/',
  '/listings/10224-lakeview-avenue': '/grand-bend/waterfront/',
  '/listings/756-riverside-drive-unit-2-london-ontario-n6h-2s4': '/london/',
  '/listings/7292-leighton-drive-port-franks-on-n0m-2l0': '/port-franks/',
  '/listings/3442-silverleaf-chase-london-on': '/london/',
  '/listings/49-gill-road': '/grand-bend/waterfront/',
  '/listings/10607-glendon-drive-komoka-ontario-n0l-1r0': '/komoka/',
  '/listings/10223-pinetree-drive-grand-bend-ontario-n0m-1t0': '/grand-bend/',
  '/listings/61-deer-ridge-lane-huron-bluewater-ontario': '/south-huron/',
  '/listings/42-scottsdale-street-london-on-n6p-1c7': '/london/',
  '/listings/49-compass-trail-port-stanley': '/port-stanley/',
  '/listings/94-mill-pond-crescent-dorchester-ontario-n0l-1g5': '/dorchester/',
  '/moving-to-sarnia-lambton-shores-with-kids-a-parents-guide-to-the-best-neighborhoods': '/blog/moving-to-sarnia-and-lambton-shores-family-relocation-guide/',
};

export function bareWave13Path(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;
  try {
    const path = decodeURIComponent(value.split('?')[0]).replace(/\/+$/, '') || '/';
    if (path.includes('..')) return null;
    return path;
  } catch {
    return null;
  }
}

export function wave13Redirect(value) {
  const bare = bareWave13Path(value);
  if (!bare || bare === '/') return null;
  if (WAVE13_REDIRECTS[bare]) return WAVE13_REDIRECTS[bare];
  if (bare === '/agents') return null;
  if (bare.startsWith('/agents/')) {
    const slug = bare.slice('/agents/'.length);
    if (slug && !slug.includes('/') && ROSTER.has(slug)) return '/our-team/' + slug + '/';
    return '/our-team/';
  }
  return null;
}

export function wave13RedirectRules() {
  const rules = Object.entries(WAVE13_REDIRECTS).map(([source, destination]) => ({
    source,
    destination,
    permanent: true,
  }));
  for (const agent of AGENTS) {
    rules.push({
      source: '/agents/' + agent.slug,
      destination: '/our-team/' + agent.slug + '/',
      permanent: true,
    });
  }
  // Require a slug so the live /agents/ directory stays a 200. Next.js :path*
  // matches the empty segment and would otherwise redirect /agents/ itself.
  rules.push({ source: '/agents/:slug', destination: '/our-team/', permanent: true });
  rules.push({ source: '/agents/:slug/:path*', destination: '/our-team/', permanent: true });
  return rules;
}
