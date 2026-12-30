export const FAVOURITES_KEY = 'prime-favourites';

export function readFavouriteIds(storage = globalThis.localStorage) {
  try {
    const current = JSON.parse(storage.getItem(FAVOURITES_KEY) || '[]');
    return Array.isArray(current) ? current.filter(item => typeof item === 'string' && item).slice(0, 50) : [];
  } catch {
    return [];
  }
}

export function writeFavouriteIds(ids, storage = globalThis.localStorage) {
  const next = [...new Set((Array.isArray(ids) ? ids : []).filter(item => typeof item === 'string' && item))].slice(0, 50);
  storage.setItem(FAVOURITES_KEY, JSON.stringify(next));
  return next;
}

export function toggleFavouriteId(listingId, storage = globalThis.localStorage) {
  const id = String(listingId || '');
  const current = readFavouriteIds(storage);
  const saved = current.includes(id);
  const next = saved ? current.filter(item => item !== id) : [...current, id];
  writeFavouriteIds(next, storage);
  return !saved;
}
