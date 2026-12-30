import { AGENTS } from './roster.mjs';
import { isGonePath } from './approved-redirects.mjs';
import { lookupRedirect, nextRedirects } from './seo-catalog.mjs';

const ARTICLES = [
  'moving-to-sarnia-and-lambton-shores-family-relocation-guide',
  'signs-that-now-is-the-time-to-sell-your-home',
  'remodeling-projects-that-will-boost-your-homes-value',
  'tips-for-first-time-homebuyers',
];

const OMITTED = new Set(['/test', '/test-2', '/neighborhood/rancho-santa-fe']);

export function normalizeLegacyPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;
  try {
    const path = decodeURIComponent(value.split('?')[0]).replace(/\/+$/, '') || '/';
    if (path.includes('..')) return null;
    return path;
  } catch {
    return null;
  }
}

export function legacyTarget(value) {
  const path = normalizeLegacyPath(value);
  if (!path) return null;
  if (OMITTED.has(path) || isGonePath(path)) return { path, status: 410, location: null };
  const destination = lookupRedirect(path);
  if (destination) return { path, status: 301, location: destination.replace(/\/+$/, '') || '/' };
  return { path, status: 200, location: path };
}

export function legacyRedirectRules() {
  return nextRedirects();
}

export const CURRENT_AGENT_SLUGS = AGENTS.map(agent => agent.slug);
export const ARTICLE_SLUGS = ARTICLES;
