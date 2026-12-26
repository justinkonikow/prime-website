const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
const CLICK_KEYS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid'];
const CAMPAIGN_ID_KEYS = ['campaign_id', 'adset_id', 'ad_id'];
const INQUIRY_PATHS = ['valuation', 'contact', 'buyer', 'registration', 'saved_search', 'listing_info', 'tour'];
const ASSET_CLASSES = ['residential', 'luxury', 'waterfront', 'commercial', 'farm', 'recreational'];
const TERRITORIES = ['london', 'byron', 'grand-bend', 'huron-county', 'port-stanley', 'waterfront', 'swo'];
const PII_KEYS = /^(name|email|phone|street_address|street|address|message|listingaddr|propertyaddress|listing_address)$/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE = /(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/;
const STREET = /\b\d{1,6}\s+[A-Za-z0-9.'-]+\s+(street|st|avenue|ave|road|rd|drive|dr|boulevard|blvd|lane|ln|court|ct|way|crescent|cres)\b/i;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi;

const text = (value, max = 160) => String(value || '').trim().slice(0, max);

export function looksLikePii(value) {
  const raw = String(value || '').replace(UUID, '');
  return EMAIL.test(raw) || PHONE.test(raw) || STREET.test(raw);
}

export function sanitizePath(value) {
  let raw = text(value, 800);
  if (!raw) return '/';
  try {
    if (/^https?:\/\//i.test(raw)) raw = new URL(raw).pathname;
  } catch {
    raw = raw.split('?')[0].split('#')[0];
  }
  raw = raw.split('?')[0].split('#')[0];
  if (!raw.startsWith('/')) raw = '/' + raw.replace(/^\/+/, '');
  raw = raw.replace(/\/{2,}/g, '/');
  if (looksLikePii(raw)) return '/';
  if (raw !== '/' && !raw.endsWith('/')) raw += '/';
  return raw.slice(0, 200) || '/';
}

export function referrerHost(value) {
  const raw = text(value, 500);
  if (!raw || raw === 'direct') return 'direct';
  try {
    const host = new URL(raw.includes('://') ? raw : 'https://' + raw).hostname.toLowerCase();
    if (!host || looksLikePii(host)) return 'direct';
    return host.slice(0, 120);
  } catch {
    const host = raw.replace(/^\/+/, '').split('/')[0].split(':')[0].toLowerCase();
    if (!host || looksLikePii(host) || !/^[a-z0-9.-]+$/.test(host)) return 'direct';
    return host.slice(0, 120);
  }
}

function safeToken(value, max = 160) {
  const raw = text(value, max);
  if (!raw || looksLikePii(raw) || /[<>]/.test(raw)) return '';
  return raw;
}

function readParams(search) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const out = {};
  for (const key of UTM_KEYS) {
    const value = safeToken(params.get(key));
    if (value) out[key] = value;
  }
  for (const key of CLICK_KEYS) {
    const value = safeToken(params.get(key), 200);
    if (value) out[key] = value;
  }
  const campaignId = safeToken(params.get('campaign_id') || params.get('hsa_cam'), 80);
  const adsetId = safeToken(params.get('adset_id') || params.get('hsa_grp'), 80);
  const adId = safeToken(params.get('ad_id') || params.get('hsa_ad'), 80);
  if (campaignId) out.campaign_id = campaignId;
  if (adsetId) out.adset_id = adsetId;
  if (adId) out.ad_id = adId;
  return out;
}

export function captureAttribution({ pathname = '/', search = '', referrer = '', capturedAt } = {}) {
  const stamp = capturedAt && !Number.isNaN(Date.parse(capturedAt)) ? new Date(capturedAt).toISOString() : '';
  return {
    landing_path: sanitizePath(pathname),
    referrer_host: referrerHost(referrer),
    ...readParams(search),
    ...(stamp ? { captured_at: stamp } : {}),
  };
}

function copyAttribution(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const captured = captureAttribution({
    pathname: source.landing_path || '/',
    search: '',
    referrer: source.referrer_host || 'direct',
    capturedAt: source.captured_at,
  });
  for (const key of [...UTM_KEYS, ...CLICK_KEYS, ...CAMPAIGN_ID_KEYS]) {
    const value = safeToken(source[key], key === 'gclid' || key === 'fbclid' ? 200 : 160);
    if (value) captured[key] = value;
  }
  return captured;
}

export function sanitizeFirstDiscovery(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return copyAttribution(raw);
}

export function inquiryPathFrom(lead = {}, sourcePage = '') {
  const kind = text(lead.kind, 40);
  const intent = text(lead.intent, 40);
  const path = sanitizePath(sourcePage || lead.sourcePage || '/');
  if (kind === 'walkthrough' || kind === 'seller' || path.startsWith('/home-valuation')) return 'valuation';
  if (kind === 'showing') return 'tour';
  if (kind === 'alert' || lead.alertKind === 'saved_search') return 'saved_search';
  if (kind === 'portal' || kind === 'registration') return 'registration';
  if (kind === 'info' || kind === 'listing_info') return 'listing_info';
  if (intent === 'buy' || path.startsWith('/buyers')) return 'buyer';
  if (INQUIRY_PATHS.includes(lead.inquiry_path)) return lead.inquiry_path;
  return 'contact';
}

export function assetClassFrom(lead = {}, fallback = '') {
  const given = text(lead.assetClass || lead.asset_class || fallback, 40);
  if (given === 'farms_land' || given === 'land' || lead.asset === 'farm' || lead.asset === 'land') return 'farm';
  if (given === 'seller') return 'residential';
  if (ASSET_CLASSES.includes(given)) return given;
  if (lead.asset === 'commercial') return 'commercial';
  if (lead.asset === 'recreational') return 'waterfront';
  return 'residential';
}

export function territoryFrom(city = '', sourcePage = '') {
  const hay = (text(city, 120) + ' ' + sanitizePath(sourcePage)).toLowerCase();
  if (/\bbyron\b/.test(hay)) return 'byron';
  if (/grand[\s-]?bend/.test(hay)) return 'grand-bend';
  if (/huron/.test(hay)) return 'huron-county';
  if (/port[\s-]?stanley/.test(hay)) return 'port-stanley';
  if (/waterfront/.test(hay)) return 'waterfront';
  if (/\blondon\b/.test(hay)) return 'london';
  return 'swo';
}

export function propertyRefFrom(value) {
  const raw = text(value, 80);
  if (!raw || looksLikePii(raw) || STREET.test(raw)) return '';
  if (/^[A-Za-z0-9][A-Za-z0-9-]{1,39}$/.test(raw)) return raw;
  return '';
}

export function sanitizeCurrentInquiry(raw, context = {}) {
  const base = copyAttribution(raw && typeof raw === 'object' ? raw : context);
  const inquiryPath = INQUIRY_PATHS.includes(raw?.inquiry_path) ? raw.inquiry_path : inquiryPathFrom(context, context.sourcePage || raw?.landing_path);
  const propertyRef = propertyRefFrom(raw?.property_ref || context.listingId || context.property_ref);
  const assetClass = assetClassFrom({ ...context, assetClass: raw?.asset_class || context.assetClass }, raw?.asset_class);
  const territory = TERRITORIES.includes(raw?.territory) ? raw.territory : territoryFrom(context.city || raw?.territory, context.sourcePage || raw?.landing_path);
  return {
    ...base,
    inquiry_path: inquiryPath,
    ...(propertyRef ? { property_ref: propertyRef } : {}),
    asset_class: assetClass,
    territory,
  };
}

export function campaignFromAttribution(first, current) {
  const source = current && typeof current === 'object' ? current : first && typeof first === 'object' ? first : {};
  return Object.fromEntries(UTM_KEYS.map(key => [key, safeToken(source[key])]).filter(([, value]) => value));
}

export function scrubAnalyticsPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const clean = {};
  for (const [key, value] of Object.entries(payload)) {
    if (PII_KEYS.test(key)) return null;
    if (value && typeof value === 'object') {
      const nested = scrubAnalyticsPayload(value);
      if (!nested) return null;
      clean[key] = nested;
      continue;
    }
    const raw = value == null ? '' : String(value);
    if (looksLikePii(raw)) return null;
    clean[key] = raw;
  }
  return clean;
}

export function publicInquiryUrl(path) {
  return sanitizePath(path);
}

export function validInquiryId(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : '';
}

export const ATTRIBUTION_FIELDS = { UTM_KEYS, CLICK_KEYS, CAMPAIGN_ID_KEYS, INQUIRY_PATHS, ASSET_CLASSES, TERRITORIES };
