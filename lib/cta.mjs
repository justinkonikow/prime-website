export function specialistAsk(area) {
  const name = String(area || '').replace(/\s+/g, ' ').trim();
  if (!name) return 'Ask a PRIME specialist';
  return 'Ask a ' + name + ' specialist';
}
