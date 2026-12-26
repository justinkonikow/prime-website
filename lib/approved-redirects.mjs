import approved from './approved-redirects.json' with { type: 'json' };
import { AGENTS } from './roster.mjs';

const LIVE_AGENT_PATHS = new Set(['/agents', ...AGENTS.map(agent => '/agents/' + agent.slug)]);

export function isLiveAgentPath(value) {
  const bare = barePath(value);
  return Boolean(bare) && LIVE_AGENT_PATHS.has(bare);
}

export const KEEP_PATHS = approved.keep;
export const GONE_PATHS = approved.gone;
export const APPROVED_REDIRECTS = approved.redirects;

const MAIN_HOSTS = new Set(['www.primebrokerage.ca', 'primebrokerage.ca', 'prototype.primebrokerage.ca']);
const HOST_ONLY_SOURCES = new Set(['/', '/blog']);

export function barePath(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;
  try {
    const path = decodeURIComponent(value.split('?')[0]).replace(/\/+$/, '') || '/';
    if (path.includes('..')) return null;
    return path;
  } catch {
    return null;
  }
}

export function isKeepPath(value) {
  const bare = barePath(value);
  return Boolean(bare) && KEEP_PATHS.some(path => barePath(path) === bare);
}

export function isGonePath(value) {
  const bare = barePath(value);
  return Boolean(bare) && GONE_PATHS.some(path => barePath(path) === bare);
}

export function approvedDestination(row) {
  const destination = row.destination;
  if (destination === '/sitemap.xml') return '/sitemap.xml';
  return destination.endsWith('/') ? destination : destination + '/';
}

export function approvedPathRedirect(value) {
  const bare = barePath(value);
  if (!bare || isKeepPath(bare) || isGonePath(bare)) return null;
  if (LIVE_AGENT_PATHS.has(bare)) return null;
  if (bare === '/agents' || bare.startsWith('/agents/')) return '/our-team/';
  const match = APPROVED_REDIRECTS.find(row => {
    if (barePath(row.source) !== bare) return false;
    if (row.host === 'www.primebrokerage.ca') return true;
    if (HOST_ONLY_SOURCES.has(barePath(row.source))) return false;
    return true;
  });
  return match ? approvedDestination(match) : null;
}

export function approvedHostRedirect(host, pathname) {
  const name = String(host || '').split(':')[0].toLowerCase().replace(/^www\./, '');
  if (name !== 'commercial.primebrokerage.ca' && name !== 'longpointliving.ca') return null;
  const bare = barePath(pathname);
  if (!bare) return null;
  const match = APPROVED_REDIRECTS.find(row => row.host.replace(/^www\./, '') === name && barePath(row.source) === bare);
  if (!match) return null;
  return 'https://www.primebrokerage.ca' + approvedDestination(match);
}

export function approvedRowRedirect(row, pathname) {
  if (barePath(row.source) !== barePath(pathname)) return null;
  if (MAIN_HOSTS.has(row.host) || row.host === 'www.primebrokerage.ca') return approvedPathRedirect(pathname);
  return approvedHostRedirect(row.host, pathname);
}
