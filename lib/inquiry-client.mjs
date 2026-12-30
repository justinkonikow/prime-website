import { captureAttribution, sanitizeCurrentInquiry, sanitizeFirstDiscovery, sanitizePath } from './attribution.mjs';
import { marketingCookiesAllowed, readConsent } from './tracking-policy.mjs';

const FIRST_KEY = 'prime_first_discovery';
const VISIT_KEY = 'prime_current_visit';
const INQUIRY_PREFIX = 'prime_inquiry:';
const FIRED_KEY = 'prime_generate_lead';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readJson(storage, key) {
  try {
    const raw = storage?.getItem?.(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(storage, key, value) {
  try { storage?.setItem?.(key, JSON.stringify(value)); } catch { /* storage may be unavailable */ }
}

export function browserStores(win = typeof window === 'undefined' ? null : window) {
  if (!win) return { session: null, local: null };
  return { session: win.sessionStorage, local: win.localStorage };
}

/** @param {any} win */
export function readConsentFromBrowser(win = typeof window === 'undefined' ? null : window) {
  if (!win) return 'denied';
  if (win.__primeConsent === 'granted' || win.__primeConsent === 'denied') return win.__primeConsent;
  return readConsent(win.document?.cookie || '');
}

/** @param {any} options */
export function captureVisit({ storage, pathname, search, referrer, capturedAt, consent = 'denied', cookieWriter } = {}) {
  const visit = captureAttribution({ pathname, search, referrer, capturedAt: capturedAt || new Date().toISOString() });
  const existing = sanitizeFirstDiscovery(readJson(storage, FIRST_KEY));
  const first = existing || visit;
  if (!existing) writeJson(storage, FIRST_KEY, first);
  writeJson(storage, VISIT_KEY, visit);
  if (marketingCookiesAllowed(consent) && typeof cookieWriter === 'function') {
    cookieWriter(FIRST_KEY, first);
  }
  return { first_discovery: first, current_visit: visit };
}

/** @param {any} options */
export function restoreFirstDiscovery({ storage, cookieValue, consent = 'denied' } = {}) {
  const stored = sanitizeFirstDiscovery(readJson(storage, FIRST_KEY));
  if (stored) return stored;
  if (!marketingCookiesAllowed(consent)) return null;
  const fromCookie = sanitizeFirstDiscovery(typeof cookieValue === 'string' ? safeParse(cookieValue) : cookieValue);
  if (fromCookie) writeJson(storage, FIRST_KEY, fromCookie);
  return fromCookie;
}

function safeParse(value) {
  try { return JSON.parse(value); } catch { return null; }
}

export function submissionInquiryId(storage, formKey, randomId = () => crypto.randomUUID()) {
  const key = INQUIRY_PREFIX + String(formKey || 'inquiry');
  const existing = storage?.getItem?.(key);
  if (existing && UUID.test(existing)) return existing;
  const id = randomId();
  try { storage?.setItem?.(key, id); } catch { /* keep the generated id for this attempt */ }
  return id;
}

export function clearSubmissionInquiryId(storage, formKey) {
  try { storage?.removeItem?.(INQUIRY_PREFIX + String(formKey || 'inquiry')); } catch { /* ignore */ }
}

/** @param {any} options */
export function inquiryPayload({ storage, formKey, context = {}, consent = 'denied', cookieWriter, cookieValue } = {}) {
  const first = restoreFirstDiscovery({ storage, cookieValue, consent }) || sanitizeFirstDiscovery(readJson(storage, FIRST_KEY)) || captureAttribution({ pathname: context.sourcePage || '/' });
  const visit = readJson(storage, VISIT_KEY) || first;
  const current = sanitizeCurrentInquiry({ ...visit, inquiry_path: context.inquiry_path }, context);
  const inquiryId = submissionInquiryId(storage, formKey);
  if (marketingCookiesAllowed(consent) && typeof cookieWriter === 'function') cookieWriter(FIRST_KEY, first);
  return {
    inquiry_id: inquiryId,
    first_discovery: first,
    current_inquiry: current,
    campaign: Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].map(key => [key, current[key] || first[key] || '']).filter(([, value]) => value)),
    sourcePage: sanitizePath(context.sourcePage || current.landing_path || '/'),
  };
}

export function markLeadFired(storage, inquiryId) {
  const seen = new Set(readJson(storage, FIRED_KEY) || []);
  if (!inquiryId || seen.has(inquiryId)) return false;
  seen.add(inquiryId);
  writeJson(storage, FIRED_KEY, [...seen]);
  return true;
}

export function leadAlreadyFired(storage, inquiryId) {
  const seen = readJson(storage, FIRED_KEY) || [];
  return Array.isArray(seen) && seen.includes(inquiryId);
}

export { UUID as INQUIRY_ID_PATTERN };
