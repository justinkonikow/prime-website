import { VowError } from './vow-client.mjs';

// Wording below is copied from VOW Datafeed Agreement 1855609 §6.3(i) and §6.3(k)
// and from PropTx VOW Best Practices items 22, 31 and 33. No feed records live here.

export const INQUIRY_LISTING_CAP = 100;
export const FEED_FRESHNESS_MS = 24 * 60 * 60 * 1000;
export const SESSION_INACTIVITY_MS = 60 * 60 * 1000;
export const PASSWORD_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

export const VOW_RELIABLE_NOTICE = 'The information is deemed reliable but is not guaranteed accurate by PROPTX.';
export const VOW_BONA_FIDE_NOTICE = 'The information provided herein must only be used by consumers that have a bona fide interest in the purchase, sale, or lease of real estate and may not be used for any commercial purpose or any other purpose.';
export const VOW_NOT_FULL_ACCESS_NOTICE = 'This search does not provide full access to PropTx’s MLS® System.';
export const VOW_COPYRIGHT_NOTICE = 'Copyright in the listing information is owned by PropTx Innovations Inc. and its licensors, including TRREB. MLS® is a trademark. These notices must not be removed or altered.';
export const BULK_EXPORT_REFUSAL = 'Bulk export of VOW listing information is not permitted.';

export function consumerRegistrationEnabled() {
  // Appendix B consumer accounts are on. Justin confirmed PropTx VOW approval
  // and the sold feed. Sold rows still require a verified session.
  return true;
}

export function passwordMeetsVowPolicy(password, email = '') {
  if (typeof password !== 'string') return false;
  if (password.length < 12 || password.length > 128) return false;
  if (/\s/.test(password)) return false;
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) return false;
  const lower = password.toLowerCase();
  const identity = String(email || '').trim().toLowerCase();
  if (identity && (lower === identity || lower.includes(identity.split('@')[0]))) return false;
  if (['password', 'proptx', 'primebrokerage', 'changeme'].some(word => lower.includes(word))) return false;
  return true;
}

export function passwordAgeAcceptable(issuedAt, now = Date.now()) {
  if (issuedAt === undefined || issuedAt === null || issuedAt === '') return true;
  const issued = Number(issuedAt);
  if (!Number.isFinite(issued) || issued > now) return false;
  return now - issued <= PASSWORD_MAX_AGE_MS;
}

export function assertFeedFresh(refreshedAt, now = Date.now()) {
  if (!Number.isFinite(refreshedAt) || refreshedAt > now || now - refreshedAt > FEED_FRESHNESS_MS)
    throw new VowError(503, 'Sold data is older than 24 hours and is not shown.');
}

const BLOCKED_ANALYTICS_KEYS = /listing|address|price|mls|postal|closeprice|sold/i;

export function analyticsParamsAllowed(params) {
  if (!params || typeof params !== 'object') return false;
  return Object.keys(params).every(key => !BLOCKED_ANALYTICS_KEYS.test(key));
}

export function reviewerCredentials(env = process.env) {
  const email = typeof env.PROPTX_REVIEWER_EMAIL === 'string' ? env.PROPTX_REVIEWER_EMAIL.trim() : '';
  const password = env.PROPTX_REVIEWER_PASSWORD;
  if (!email && (password === undefined || password === '')) return null;
  if (!email || typeof password !== 'string' || !passwordMeetsVowPolicy(password, email))
    throw new VowError(503, 'The PropTx reviewer account is not configured to the VOW password policy.');
  return { email, password, role: 'reviewer' };
}
