export function articleFor(name) {
  const word = String(name || '').trim().split(/\s+/)[0] || '';
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

export function specialistAsk(area) {
  const name = String(area || '').replace(/\s+/g, ' ').trim();
  if (!name) return 'Ask a PRIME specialist';
  return 'Ask ' + articleFor(name) + ' ' + name + ' specialist';
}
