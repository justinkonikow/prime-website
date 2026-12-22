'use client';

import { confirmedLeadEvent } from '../lib/analytics-events.mjs';
import { trackConfirmedLead, trackFormStart, trackPhoneClick, trackSignUp, emitTrackingEvent } from '../lib/lead-tracking.mjs';
import { readConsentFromBrowser } from '../lib/inquiry-client.mjs';
import { productionTrackingAllowed } from '../lib/tracking-policy.mjs';
import { sanitizeCurrentInquiry, sanitizeFirstDiscovery, sanitizePath, scrubAnalyticsPayload } from '../lib/attribution.mjs';

const seen = new Set<string>();

type TrackWindow = Window & {
  gtag?: (type: string, eventName: string, values: Record<string, string>) => void;
  fbq?: (...args: unknown[]) => void;
  __primeTrackingDebug?: unknown[];
  __primePublic?: boolean;
  __primeAdsSendTo?: string;
};

function options() {
  const win = window as TrackWindow;
  return {
    consent: readConsentFromBrowser(window),
    host: win.location.hostname,
    env: { PRIME_PUBLIC: win.__primePublic ? '1' : '' },
    storage: win.sessionStorage,
    gtag: typeof win.gtag === 'function' ? win.gtag.bind(win) : null,
    fbq: typeof win.fbq === 'function' ? win.fbq.bind(win) : null,
    adsSendTo: win.__primeAdsSendTo || '',
    debugTarget: win,
  };
}

export function reportConfirmedLead(
  data: { ok?: boolean; testOnly?: boolean; reference?: string; inquiry_id?: string; first_discovery?: unknown; current_inquiry?: unknown },
  fields: { lead_type: string; source_page: string; asset_class?: string; area?: string; inquiry_path?: string; territory?: string; property_ref?: string },
) {
  const opts = options();
  if (data?.ok === true && data.testOnly === true) {
    const inquiryId = typeof data.inquiry_id === 'string' ? data.inquiry_id : typeof data.reference === 'string' ? data.reference : '';
    if (!inquiryId || seen.has(inquiryId)) return;
    if (productionTrackingAllowed({ env: opts.env, host: opts.host, consent: opts.consent })) return;
    seen.add(inquiryId);
    const first = sanitizeFirstDiscovery(data.first_discovery);
    const current = data.current_inquiry ? sanitizeCurrentInquiry(data.current_inquiry, fields) : null;
    const params = scrubAnalyticsPayload({
      inquiry_id: inquiryId,
      lead_type: String(fields.lead_type || ''),
      source_page: sanitizePath(String(fields.source_page || '').split('?')[0]),
      inquiry_path: String(fields.inquiry_path || current?.inquiry_path || ''),
      ...(first ? Object.fromEntries(Object.entries(first).filter(([, value]) => value).map(([key, value]) => ['first_' + key, String(value)])) : {}),
      ...(current ? Object.fromEntries(Object.entries(current).filter(([, value]) => value).map(([key, value]) => ['current_' + key, String(value)])) : {}),
    });
    if (!params) return;
    emitTrackingEvent({
      ...opts,
      name: 'generate_lead',
      inquiryId,
      params,
    });
    return;
  }
  const event = confirmedLeadEvent(data, fields, seen);
  if (!event) return;
  trackConfirmedLead(data, { ...fields, ...event.params }, opts);
}

export function reportNamedEvent(name: string, params: Record<string, string>) {
  if (name === 'sign_up') {
    trackSignUp({ ...options(), sourcePage: params.source_page || '/account/' });
    return;
  }
  emitTrackingEvent({ ...options(), name, params });
}

export function reportFormStart(formKey: string, sourcePage: string) {
  trackFormStart(formKey, { ...options(), sourcePage });
}

export function reportPhoneClick(href: string, sourcePage: string, websiteTel = '') {
  trackPhoneClick(href, { ...options(), sourcePage, websiteTel });
}
