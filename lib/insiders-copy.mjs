export const INSIDERS_LIST_ID = '664ecea680';
export const INSIDERS_CATEGORY_ID = '79048';
export const INSIDERS_OPTION_ID = '64';
export const INSIDERS_PERMISSION_ID = '35737';
export const INSIDERS_DATACENTER = 'us7';

export const INSIDERS_CONSENT = 'Yes, email me the free report and PRIME Insiders, with market updates, listings, events and real estate news from PRIME Real Estate Brokerage. I can unsubscribe at any time.';

export const REGION_OPTIONS = [
  { value: 'southwestern', label: 'Southwestern Ontario', tag: 'PI Region: Southwestern Ontario' },
  { value: 'other-ontario', label: 'Other Ontario regions', tag: 'PI Region: Other Ontario' },
  { value: 'elsewhere', label: 'Elsewhere in Canada', tag: 'PI Region: Elsewhere in Canada' },
];

export const WATCH_OPTIONS = [
  { value: 'homes', label: 'Homes', tag: 'PI Watch: Homes' },
  { value: 'luxury', label: 'Luxury', tag: 'PI Watch: Luxury' },
  { value: 'farms', label: 'Farms and land', tag: 'PI Watch: Farms and Land' },
  { value: 'commercial', label: 'Commercial', tag: 'PI Watch: Commercial' },
  { value: 'investment', label: 'Investment and multi-family', tag: 'PI Watch: Investment and Multi-family' },
];

export const SOURCE_TAGS = {
  broad: 'PI Source: Meta Ad Broad',
  farms: 'PI Source: Meta Ad Farms',
  invest: 'PI Source: Meta Ad Invest',
  footer: 'PI Source: Website Footer',
};

export const ALLOWED_TAGS = [
  ...REGION_OPTIONS.map(option => option.tag),
  ...WATCH_OPTIONS.map(option => option.tag),
  SOURCE_TAGS.broad,
  SOURCE_TAGS.farms,
  SOURCE_TAGS.invest,
  SOURCE_TAGS.footer,
];

export const RETRY_MESSAGE = 'We could not save your signup. Please try again.';
export const RATE_MESSAGE = 'Please wait a moment and try again.';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sourceTagFromUtm(value) {
  const key = String(value || '').trim().toLowerCase();
  if (key === 'broad' || key === 'farms' || key === 'invest') return SOURCE_TAGS[key];
  return '';
}

export function tagsForSignup({ source, region, watch }) {
  const tags = [];
  if (source === 'footer') {
    tags.push(SOURCE_TAGS.footer);
    return tags;
  }
  const regionTag = REGION_OPTIONS.find(option => option.value === region)?.tag;
  if (regionTag) tags.push(regionTag);
  for (const value of watch || []) {
    const tag = WATCH_OPTIONS.find(option => option.value === value)?.tag;
    if (tag && !tags.includes(tag)) tags.push(tag);
  }
  const sourceTag = sourceTagFromUtm(source);
  if (sourceTag) tags.push(sourceTag);
  return tags.filter(tag => ALLOWED_TAGS.includes(tag));
}

export function validateInsidersSignup(raw) {
  const errors = {};
  const firstName = String(raw?.firstName || '').trim();
  const email = String(raw?.email || '').trim().toLowerCase();
  const source = String(raw?.source || 'report').trim();
  const region = String(raw?.region || '').trim();
  const watch = Array.isArray(raw?.watch) ? raw.watch.map(value => String(value)) : [];
  const consent = raw?.consent === true;
  const honeypot = String(raw?.company || raw?.website || '').trim();

  if (firstName.length < 1 || firstName.length > 80) errors.firstName = 'Please enter your first name.';
  if (!EMAIL.test(email) || email.length > 254) errors.email = 'Please enter a valid email address.';
  if (!consent) errors.consent = 'Please agree to receive the report and PRIME Insiders.';

  if (source !== 'footer') {
    if (!REGION_OPTIONS.some(option => option.value === region)) errors.region = 'Please pick where you are looking.';
    const allowedWatch = new Set(WATCH_OPTIONS.map(option => option.value));
    const chosen = [...new Set(watch.filter(value => allowedWatch.has(value)))];
    if (!chosen.length) errors.watch = 'Please pick at least one.';
    return {
      ok: Object.keys(errors).length === 0,
      errors,
      honeypot: Boolean(honeypot),
      value: { firstName, email, source, region, watch: chosen, consent, eventId: String(raw?.eventId || '').trim() },
    };
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    honeypot: Boolean(honeypot),
    value: { firstName, email, source: 'footer', region: '', watch: [], consent, eventId: '' },
  };
}
