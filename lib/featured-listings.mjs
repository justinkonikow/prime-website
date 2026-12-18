import { cities, satellites } from './listings.mjs';

const AREA = new Set([
  ...cities,
  ...Object.keys(satellites),
  ...Object.values(satellites),
  'Huron County',
  'Lambton',
  'Middlesex Centre',
  'London South',
]);

const RESIDENTIAL = /residential/i;

export function inPrimeArea(city) {
  return AREA.has(String(city || '').trim());
}

export function residentialAsset(propertyType) {
  const type = String(propertyType || '');
  if (!type) return true;
  return RESIDENTIAL.test(type);
}

// Counts only. The returned listings are the cards a page may render.
export function featuredMix(listings) {
  const rows = Array.isArray(listings) ? listings : [];
  let inArea = 0;
  let outsideArea = 0;
  let outsideAsset = 0;
  const kept = [];
  for (const row of rows) {
    const city = row && (row.city || row.City) || '';
    const type = row && (row.propertyType || row.PropertyType) || '';
    if (!inPrimeArea(city)) {
      outsideArea += 1;
      continue;
    }
    if (!residentialAsset(type)) {
      outsideAsset += 1;
      continue;
    }
    inArea += 1;
    if (kept.length < 6) kept.push(row);
  }
  return {
    considered: rows.length,
    inArea,
    outsideArea,
    outsideAsset,
    shown: kept.length,
    listings: kept,
  };
}
