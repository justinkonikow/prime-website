import { looksLikePii, sanitizeCurrentInquiry, sanitizeFirstDiscovery, sanitizePath, scrubAnalyticsPayload } from './attribution.mjs';

const BLOCKED = /@|\$[0-9]|street|postal|listingkey/i;

function flattenAttribution(prefix, value) {
  if (!value || typeof value !== 'object') return {};
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    if (item == null || item === '') continue;
    out[prefix + key] = String(item);
  }
  return out;
}

export function confirmedLeadEvent(data, fields, seen = new Set()) {
  if (!data || data.ok !== true || data.testOnly === true) return null;
  const reference = typeof data.inquiry_id === 'string' && data.inquiry_id
    ? data.inquiry_id
    : typeof data.reference === 'string' ? data.reference : '';
  if (!reference || seen.has(reference)) return null;
  const first = sanitizeFirstDiscovery(data.first_discovery || fields.first_discovery);
  const current = data.current_inquiry || fields.current_inquiry
    ? sanitizeCurrentInquiry(data.current_inquiry || fields.current_inquiry, fields)
    : null;
  const params = {
    inquiry_id: reference,
    lead_type: String(fields.lead_type || ''),
    source_page: sanitizePath(String(fields.source_page || '').split('?')[0]),
    asset_class: String(fields.asset_class || current?.asset_class || ''),
    area: String(fields.area || ''),
    inquiry_path: String(fields.inquiry_path || current?.inquiry_path || ''),
    territory: String(fields.territory || current?.territory || ''),
    ...(fields.property_ref || current?.property_ref ? { property_ref: String(fields.property_ref || current.property_ref) } : {}),
    ...flattenAttribution('first_', first),
    ...flattenAttribution('current_', current),
  };
  if (Object.values(params).some(value => looksLikePii(value)) || BLOCKED.test(JSON.stringify(params))) return null;
  const clean = scrubAnalyticsPayload(params);
  if (!clean) return null;
  seen.add(reference);
  return { name: 'generate_lead', params: clean };
}
