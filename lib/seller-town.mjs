// Parse a seller town from a typed property address.
// Safe to import from client components: no secrets and no I/O.

import { MAJOR_MARKETS } from './community-markets.mjs';

export const SELLER_TOWN_FALLBACK = 'Southwestern Ontario';

const EXTRA_TOWNS = [
  'Bayfield',
  'Grand Bend',
  'Port Stanley',
  'St. Thomas',
  'St Thomas',
  'St. Marys',
  'St Marys',
  'Bright\'s Grove',
  'Brights Grove',
  'Mt Brydges',
  'Mount Brydges',
  'Goderich',
  'Bluewater',
  'Central Huron',
  'Huron County',
  'South Huron',
  'Lambton Shores',
];

const SKIP_SEGMENTS = new Set([
  'on',
  'ontario',
  'canada',
  'ca',
]);

function fold(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[.'’]/g, '')
    .replace(/\bsaint\b/g, 'st')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleTown(value) {
  const folded = fold(value);
  if (folded === 'st thomas') return 'St. Thomas';
  if (folded === 'st marys') return 'St. Marys';
  if (folded === 'brights grove') return 'Bright\'s Grove';
  if (folded === 'mt brydges' || folded === 'mount brydges') return 'Mt Brydges';
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function knownTowns() {
  const names = new Map();
  const add = (name) => {
    const label = String(name || '').replace(/\s+Waterfront$/i, '').trim();
    if (!label || /living in|^farms$|^vacant land$/i.test(label)) return;
    names.set(fold(label), titleTown(label));
  };
  for (const market of MAJOR_MARKETS) {
    for (const sub of market.submarkets || []) add(sub.name);
  }
  for (const name of EXTRA_TOWNS) add(name);
  names.delete(fold(SELLER_TOWN_FALLBACK));
  return [...names.entries()].sort((a, b) => b[0].length - a[0].length);
}

const TOWNS = knownTowns();

function postalLike(value) {
  return /^[a-z]\d[a-z]\s*\d[a-z]\d$/i.test(String(value || '').replace(/\s+/g, ' ').trim());
}

function streetLike(value) {
  const text = String(value || '').trim();
  if (!text) return true;
  if (/^\d/.test(text)) return true;
  return /\b(st|street|ave|avenue|rd|road|blvd|drive|dr|cres|court|ct|lane|ln|way|line|hwy|highway)\b\.?$/i.test(text);
}

function matchKnown(text) {
  const folded = fold(text);
  if (!folded) return '';
  for (const [key, label] of TOWNS) {
    const pattern = new RegExp('(?:^|[^a-z0-9])' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:$|[^a-z0-9])');
    if (pattern.test(folded)) return label;
  }
  return '';
}

function commaTown(address) {
  const parts = String(address || '')
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
    .filter(part => !SKIP_SEGMENTS.has(fold(part)) && !postalLike(part));
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const part = parts[index];
    const known = matchKnown(part);
    if (known) return known;
    if (!streetLike(part) && /^[A-Za-z][A-Za-z.'’\-\s]{1,40}$/.test(part)) return titleTown(part);
  }
  return '';
}

export function townFromAddress(address, fallback = SELLER_TOWN_FALLBACK) {
  const text = String(address || '').replace(/\s+/g, ' ').trim();
  if (!text) return fallback;
  const fromComma = commaTown(text);
  if (fromComma) return fromComma;
  const known = matchKnown(text);
  if (known) return known;
  return fallback;
}

export function sellerCity(address, initialArea = '') {
  const parsed = townFromAddress(address, '');
  if (parsed) return parsed;
  const seed = String(initialArea || '').trim();
  if (seed && fold(seed) !== fold(SELLER_TOWN_FALLBACK)) return seed;
  return SELLER_TOWN_FALLBACK;
}

export function curiousWatchHref(city) {
  const name = String(city || '').trim() || SELLER_TOWN_FALLBACK;
  return '/alerts/?area=' + encodeURIComponent(name);
}
