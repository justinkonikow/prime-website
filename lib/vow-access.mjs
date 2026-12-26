const DEFAULT_BLOCKED = [
  'remax.*',
  'royallepage.*',
  'kw.com',
  'kwcanada.*',
  'century21.*',
  'sothebysrealty.*',
  'chestnutpark.*',
  'engelvoelkers.*',
  'exprealty.*',
  'rightathome.*',
  'sutton.*',
  'coldwellbanker.*',
  'homelife.*',
  'exitrealty.*',
  'theagencyre.*',
  'corcoran.*',
  'harveykalles.*',
  'bosleyrealestate.*',
  'foresthill.*',
  'revelrealty.*',
  'realbroker.*',
  'onereal.*',
  'lptrealty.*',
  'c21.*',
  'kellerwilliams.*',
  'rpage.*',
  'coldwellbankercanada.*',
];

export const VOW_BROKERAGE_BLOCK_MESSAGE = 'PRIME\'s sold data portal is reserved for home buyers and sellers, not competing real estate brokerages. Brokerage professionals should use MLS or Matrix for sold information.';
export const VOW_ATTESTATION_MESSAGE = 'Confirm that you are a consumer looking to buy or sell real estate for personal use, and that you agree to the VOW Terms of Use.';
export const VOW_REVOKED_MESSAGE = 'Account access revoked. Contact PRIME if you believe this is a mistake.';
export const VOW_DAILY_SOLD_MESSAGE = 'You have reached today\'s limit for sold listing details. Please try again after 24 hours, or call PRIME if you are actively buying or selling.';
export const PRIME_TEAM_DOMAIN = 'primebrokerage.ca';
export const CONSUMER_DAILY_SOLD_LIMIT = 40;
export const PRIME_AGENT_DAILY_SOLD_LIMIT = 400;

export function emailDomain(email) {
  const value = String(email || '').trim().toLowerCase();
  const at = value.lastIndexOf('@');
  if (at < 1 || at === value.length - 1) return '';
  return value.slice(at + 1).replace(/\.+$/, '');
}

export function primeTeamEmail(email) {
  const domain = emailDomain(email);
  return domain === PRIME_TEAM_DOMAIN || domain.endsWith('.' + PRIME_TEAM_DOMAIN);
}

export function consumerPortalRole(role) {
  return role === 'client' || role === 'prime_agent';
}

export function roleForEmail(email) {
  return primeTeamEmail(email) ? 'prime_agent' : 'client';
}

function patternList(env = process.env) {
  const extra = String(env.VOW_BLOCKED_DOMAINS || '')
    .split(/[\s,]+/)
    .map(item => item.trim().toLowerCase())
    .filter(Boolean);
  return [...DEFAULT_BLOCKED, ...extra];
}

export function domainMatchesPattern(domain, pattern) {
  const host = String(domain || '').trim().toLowerCase().replace(/\.+$/, '');
  const rule = String(pattern || '').trim().toLowerCase().replace(/\.+$/, '');
  if (!host || !rule) return false;
  if (rule.endsWith('.*')) {
    const label = rule.slice(0, -2);
    if (!label || label.includes('*') || label.includes('.')) return false;
    return host.split('.').includes(label);
  }
  return host === rule || host.endsWith('.' + rule);
}

export function competingBrokerageEmail(email, env = process.env) {
  if (primeTeamEmail(email)) return false;
  const domain = emailDomain(email);
  if (!domain) return false;
  return patternList(env).some(pattern => domainMatchesPattern(domain, pattern));
}

export function revokedEmailListed(email, env = process.env) {
  const value = String(email || '').trim().toLowerCase();
  if (!value) return false;
  return String(env.VOW_REVOKED_EMAILS || '')
    .split(/[\s,]+/)
    .map(item => item.trim().toLowerCase())
    .filter(Boolean)
    .includes(value);
}

export function dailySoldLimit(role, env = process.env) {
  const consumer = Number(env.VOW_DAILY_SOLD_LIMIT);
  const agent = Number(env.VOW_AGENT_DAILY_SOLD_LIMIT);
  if (role === 'prime_agent') {
    return Number.isSafeInteger(agent) && agent > 0 ? agent : PRIME_AGENT_DAILY_SOLD_LIMIT;
  }
  return Number.isSafeInteger(consumer) && consumer > 0 ? consumer : CONSUMER_DAILY_SOLD_LIMIT;
}

export function vowSignupDecision(email, env = process.env) {
  if (revokedEmailListed(email, env)) return { allowed: false, status: 403, error: VOW_REVOKED_MESSAGE };
  if (competingBrokerageEmail(email, env)) return { allowed: false, status: 403, error: VOW_BROKERAGE_BLOCK_MESSAGE };
  return { allowed: true, role: roleForEmail(email) };
}

export function adminApiSecret(env = process.env) {
  const secret = String(env.ADMIN_API_SECRET || '').trim();
  return secret.length >= 16 ? secret : '';
}

export function adminRequestAuthorized(request, env = process.env) {
  const secret = adminApiSecret(env);
  if (!secret) return { ok: false, status: 503, error: 'Admin access is unavailable.' };
  const header = String(request.headers.get('authorization') || '');
  const bearer = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  const alt = String(request.headers.get('x-admin-api-secret') || '').trim();
  const presented = bearer || alt;
  if (!presented || presented.length !== secret.length) return { ok: false, status: 401, error: 'Admin authorization is required.' };
  let mismatch = 0;
  for (let i = 0; i < secret.length; i++) mismatch |= presented.charCodeAt(i) ^ secret.charCodeAt(i);
  if (mismatch) return { ok: false, status: 401, error: 'Admin authorization is required.' };
  return { ok: true };
}
