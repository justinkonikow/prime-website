const PRODUCTION_HOSTS = new Set(['www.primebrokerage.ca', 'primebrokerage.ca']);
const BLOCKED_HOSTS = new Set(['prototype.primebrokerage.ca', 'localhost', '127.0.0.1']);

export function normalizeHost(value) {
  return String(value || '').trim().toLowerCase().replace(/:\d+$/, '');
}

export function isProductionHost(host) {
  const name = normalizeHost(host);
  if (!name || BLOCKED_HOSTS.has(name) || name.endsWith('.localhost')) return false;
  return PRODUCTION_HOSTS.has(name);
}

export function readConsent(source) {
  if (source && typeof source === 'object' && !Array.isArray(source)) {
    if (source.consent === 'granted' || source.consent === 'denied') return source.consent;
    if (source.prime_consent === 'granted' || source.prime_consent === 'denied') return source.prime_consent;
    source = source.cookie || source.cookieHeader || '';
  }
  const raw = String(source || '');
  const match = raw.match(/(?:^|;\s*)prime_consent=(granted|denied)\b/);
  if (match) return match[1];
  if (raw === 'granted' || raw === 'denied') return raw;
  return 'denied';
}

export function consentChoicePending(source) {
  if (source && typeof source === 'object' && !Array.isArray(source)) {
    if (source.consent === 'granted' || source.consent === 'denied') return false;
    if (source.prime_consent === 'granted' || source.prime_consent === 'denied') return false;
    source = source.cookie || source.cookieHeader || '';
  }
  const raw = String(source || '');
  if (raw === 'granted' || raw === 'denied') return false;
  return !/(?:^|;\s*)prime_consent=(granted|denied)\b/.test(raw);
}

export function marketingCookiesAllowed(consent) {
  return readConsent(consent) === 'granted';
}

export function productionTrackingAllowed({ env = {}, host = '', consent = 'denied' } = {}) {
  return env.PRIME_PUBLIC === '1' && isProductionHost(host) && readConsent(consent) === 'granted';
}

export function conversionAllowed(options) {
  return productionTrackingAllowed(options);
}

export function stagingDebugAllowed({ env = {}, host = '' } = {}) {
  return !(env.PRIME_PUBLIC === '1' && isProductionHost(host));
}
