// Visitor-facing seller funnel copy and the tags that go with it.
// This module is safe to import from client components: no secrets and no I/O.

export const BROKERAGE = 'PRIME Real Estate Brokerage';
export const PHONE_DISPLAY = '519-473-9992';
export const PHONE_TEL = '+15194739992';
export const OFFICE_LINE = '302-200 Villagewalk Boulevard, London, ON N5X 0A6';

export const SELLER_CONSENT = 'Yes, PRIME Real Estate Brokerage may contact me by email, phone and text about my property and send me market updates. I can unsubscribe at any time.';
export const BUYER_CONSENT = 'Yes, PRIME Real Estate Brokerage may contact me about this request. I can unsubscribe at any time.';

export const PROPERTY_TYPES = [
  ['house', 'House'],
  ['condo', 'Condo or townhouse'],
  ['cottage', 'Cottage or waterfront'],
  ['farm', 'Farm or land'],
  ['commercial', 'Commercial or investment'],
  ['other', 'Other'],
];

const TYPE_ALIASES = {
  residential: 'house',
  home: 'house',
  homes: 'house',
  house: 'house',
  condo: 'condo',
  townhouse: 'condo',
  waterfront: 'cottage',
  cottage: 'cottage',
  recreational: 'cottage',
  recreation: 'cottage',
  commercial: 'commercial',
  farm: 'farm',
  farms: 'farm',
  farms_land: 'farm',
  land: 'farm',
  other: 'other',
};

export function valuationType(value) {
  const key = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  return TYPE_ALIASES[key] || 'house';
}

export const TIMELINES = [
  { value: '0-3', label: 'Within 3 months', tag: 'Hot - 0-3 mo', timelineTag: 'Timeline: 0-3 months', subject: '[HOT 0-3mo]', phone: true },
  { value: '3-12', label: 'In 3 to 12 months', tag: 'Warm - 3-12 mo', timelineTag: 'Timeline: 3-12 months', subject: '[WARM 3-12mo]', phone: true },
  { value: 'curious', label: 'Just curious', tag: 'Nurture - home value', timelineTag: 'Timeline: Just curious', subject: '[NURTURE]', phone: false },
];

const PLACES = ['Byron', 'Grand Bend', 'Bayfield', 'Exeter', 'South Huron', 'Huron County', 'Goderich', 'London', 'Lambton Shores', 'Bluewater', 'Central Huron'];

export function timelineByValue(value) {
  return TIMELINES.find(item => item.value === value) || null;
}

export function timelineLabel(value) {
  return timelineByValue(value)?.label || '';
}

export function homeValuePlace(lead) {
  const city = String(lead?.city || '').replace(/[\r\n]/g, ' ').trim();
  if (city) return city.slice(0, 80);
  const address = String(lead?.propertyAddress || '');
  return PLACES.find(place => address.toLowerCase().includes(place.toLowerCase())) || '';
}

export function homeValueSubject(lead) {
  const item = timelineByValue(lead?.timeline);
  if (!item) return '';
  const place = homeValuePlace(lead);
  const time = String(lead?.preferredTime || '').replace(/[\r\n]/g, ' ').trim();
  return item.subject + ' Home value' + (place ? ', ' + place : '') + (time ? ': ' + time : '');
}

export function commercialAwardYear(env = process.env) {
  const year = String(env?.COMMERCIAL_AWARD_YEAR || '').trim();
  return /^\d{4}$/.test(year) ? year : '';
}

export function commercialAwardSentence(env = process.env) {
  const year = commercialAwardYear(env);
  if (!year) return '';
  return 'PRIME was named Commercial Brokerage of the Year by the Consumer Choice Award ' + year + '.';
}

export function commercialAwardProof(env = process.env) {
  const year = commercialAwardYear(env);
  const base = 'Consumer Choice Award: Commercial Brokerage of the Year';
  return year ? base + ' ' + year : base;
}

export const VALUE_RANGE_PROMISE = 'A PRIME local specialist is reviewing your home now and will reach out shortly with your value range.';
export const SESSION_FOLLOW_UP = 'A PRIME local specialist is reviewing your home now and will reach out shortly with your value range.';
export const PICKER_NOTE = "No time works? We'll email your value range either way.";

export const SESSION_OFFER = [
  ['A proper opinion of value.', 'A PRIME specialist reviews the property and what is competing with it.'],
  ['Your pricing strategy.', 'How to price it for the result you want.'],
  ['Your timeline and net proceeds estimate.', 'A plan for the timing, and an estimate of what could be left. The estimate is not financial advice.'],
];

export const VALUE_BULLETS = [
  'A real person reviews your property: house, condo, cottage, farm or commercial.',
  'Your range arrives by email from a PRIME specialist.',
];
