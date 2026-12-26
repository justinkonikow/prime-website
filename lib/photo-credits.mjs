import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const manifest = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'poi-manifest.json'), 'utf8'));

const CREDITS = new Map();
for (const row of [...(manifest.markets || []), ...(manifest.asset_classes || [])]) {
  if (!row || !row.image) continue;
  CREDITS.set(row.image, row);
}

export function photoRecord(src = '') {
  const file = String(src || '').split('/').pop() || '';
  return CREDITS.get(file) || null;
}

export function photoCredit(src = '') {
  const row = photoRecord(src);
  if (!row) return null;
  const license = String(row.license || '');
  if (!/^CC BY/i.test(license)) return null;
  return {
    landmark: row.landmark || '',
    author: row.author || '',
    license,
    commonsPage: row.commons_page || '',
    image: row.image,
  };
}

export function ccCreditsFor(sources = []) {
  const seen = new Set();
  const credits = [];
  for (const src of sources) {
    const credit = photoCredit(src);
    if (!credit || seen.has(credit.image)) continue;
    seen.add(credit.image);
    credits.push(credit);
  }
  return credits;
}
