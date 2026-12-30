export function cookieValue(request, name) {
  const header = String(request?.headers?.get?.('cookie') || '');
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    const raw = part.slice(eq + 1).trim();
    try { return decodeURIComponent(raw); }
    catch { return ''; }
  }
  return '';
}
