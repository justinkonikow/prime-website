import { confirmedLeadEvent } from './analytics-events.mjs';
import { scrubAnalyticsPayload } from './attribution.mjs';
import { conversionAllowed, readConsent, stagingDebugAllowed } from './tracking-policy.mjs';
import { leadAlreadyFired, markLeadFired } from './inquiry-client.mjs';

const memorySeen = new Set();

export function resetTrackingMemory() {
  memorySeen.clear();
}

function debugPush(target, event) {
  if (!target) return;
  target.__primeTrackingDebug = target.__primeTrackingDebug || [];
  target.__primeTrackingDebug.push(event);
}

export function phoneTargetType(href, websiteTel = '') {
  const digits = String(href || '').replace(/\D/g, '');
  const tracked = String(websiteTel || '').replace(/\D/g, '');
  if (tracked && digits && digits.endsWith(tracked.slice(-10)) && tracked.slice(-10) !== '5194739992') return 'tracked_website';
  return 'office_fallback';
}

/** @param {any} options */
export function emitTrackingEvent({
  name,
  params = {},
  inquiryId = '',
  consent = 'denied',
  host = '',
  env = {},
  storage = null,
  gtag = null,
  fbq = null,
  adsSendTo = '',
  debugTarget = null,
} = {}) {
  const clean = scrubAnalyticsPayload(params);
  if (!clean) return { fired: false, reason: 'pii' };
  const event = { name, params: clean, inquiry_id: inquiryId || undefined };
  const production = conversionAllowed({ env, host, consent: readConsent(consent) });
  if (!production) {
    if (stagingDebugAllowed({ env, host })) debugPush(debugTarget, event);
    return { fired: false, debug: true, event };
  }
  if (name === 'generate_lead') {
    if (!inquiryId) return { fired: false, reason: 'missing_inquiry_id' };
    if (memorySeen.has(inquiryId) || leadAlreadyFired(storage, inquiryId)) return { fired: false, reason: 'duplicate' };
    memorySeen.add(inquiryId);
    markLeadFired(storage, inquiryId);
  }
  if (typeof gtag === 'function') gtag('event', name, clean);
  if (name === 'generate_lead') {
    if (adsSendTo && typeof gtag === 'function') gtag('event', 'conversion', { send_to: adsSendTo, transaction_id: inquiryId });
    if (typeof fbq === 'function') fbq('track', 'Lead', {}, { eventID: inquiryId });
  }
  return { fired: true, event };
}

export function trackConfirmedLead(data, fields, options = {}) {
  const inquiryId = typeof data?.inquiry_id === 'string' ? data.inquiry_id : typeof data?.reference === 'string' ? data.reference : '';
  const built = confirmedLeadEvent({ ...data, reference: inquiryId, inquiry_id: inquiryId }, fields, new Set());
  if (!built) return { fired: false, reason: 'rejected' };
  return emitTrackingEvent({
    ...options,
    name: 'generate_lead',
    params: built.params,
    inquiryId,
  });
}

export function trackFormStart(formKey, options = {}) {
  const key = 'form_start:' + String(formKey || 'form');
  if (memorySeen.has(key)) return { fired: false, reason: 'duplicate' };
  memorySeen.add(key);
  return emitTrackingEvent({ ...options, name: 'form_start', params: { form_id: String(formKey || 'form'), source_page: options.sourcePage || '/' } });
}

export function trackPhoneClick(href, options = {}) {
  return emitTrackingEvent({
    ...options,
    name: 'phone_call_click',
    params: {
      phone_target_type: phoneTargetType(href, options.websiteTel),
      source_page: options.sourcePage || '/',
    },
  });
}

export function trackSignUp(options = {}) {
  const key = 'sign_up';
  if (memorySeen.has(key)) return { fired: false, reason: 'duplicate' };
  memorySeen.add(key);
  return emitTrackingEvent({ ...options, name: 'sign_up', params: { source_page: options.sourcePage || '/account/' } });
}
