// Title-case a user-typed property address without flattening postal codes
// or directional / province abbreviations.

const KEEP_UPPER = new Set([
  'ON', 'AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'NT', 'NU', 'PE', 'QC', 'SK', 'YT',
  'SW', 'NE', 'NW', 'SE', 'N', 'S', 'E', 'W', 'RR', 'PO',
]);

function titleWord(word) {
  if (!word) return word;
  const upper = word.toUpperCase();
  if (KEEP_UPPER.has(upper)) return upper;
  if (/^[A-Z]\d[A-Z]$/i.test(word) || /^[A-Z]\d[A-Z]\d[A-Z]\d$/i.test(word) || /^\d[A-Z]\d$/i.test(word)) {
    return upper;
  }
  if (/^\d+[A-Z]?$/i.test(word)) return word.replace(/[a-z]/g, ch => ch.toUpperCase());
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

export function titleCaseAddress(value) {
  return String(value || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(token => token.replace(/[A-Za-z0-9]+/g, titleWord))
    .join(' ');
}
