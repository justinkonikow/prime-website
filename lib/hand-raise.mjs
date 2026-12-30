export const HAND_RAISE_CONSENT = 'By sending this form, you agree that PRIME Real Estate Brokerage may use these details to handle what you sent. If you ask to talk to someone, ask about your home\'s value, or plan to move within 6 months, you agree that we may contact you about it by email, and by phone or text if you gave a number. You can tell us to stop at any time by replying to us or emailing info@primebrokerage.ca. This form does not sign you up for our newsletter.';

export const HAND_RAISE_VERSION = 'insiders-handraise-v2-draft';

const INTENTS = new Set(['buying', 'selling', 'investing']);
const TIMELINES = new Set(['0-3', '3-6', '6-12', '12+', 'just-curious']);

export function cleanHandRaiseToken(value) {
  return String(value || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
}

export function handRaiseQualifies({ request, timeline, propertyAddress }) {
  const req = request === 'talk' || request === 'valuation' ? request : 'none';
  const address = String(propertyAddress || '').trim();
  return req !== 'none' || address !== '' || timeline === '0-3' || timeline === '3-6';
}

export function leadIntentFromHandRaise(intents) {
  const chosen = Array.isArray(intents) ? intents : [];
  if (chosen.includes('selling')) return 'sell';
  if (chosen.includes('buying')) return 'buy';
  if (chosen.includes('investing')) return 'invest';
  return 'general';
}

export function validateHandRaise(raw) {
  const errors = {};
  const name = String(raw?.name || '').trim();
  const email = String(raw?.email || '').trim().toLowerCase();
  const phone = String(raw?.phone || '').trim();
  const propertyAddress = String(raw?.propertyAddress || '').trim();
  const timeline = String(raw?.timeline || '').trim();
  const request = raw?.request === 'talk' || raw?.request === 'valuation' ? raw.request : 'none';
  const intents = Array.isArray(raw?.intents) ? [...new Set(raw.intents.map(value => String(value)).filter(value => INTENTS.has(value)))] : [];
  const src = cleanHandRaiseToken(raw?.src);
  const issue = cleanHandRaiseToken(raw?.issue);
  const honeypot = String(raw?.company || '').trim();

  if (!intents.length) errors.intents = 'Pick at least one.';
  if (!TIMELINES.has(timeline)) errors.timeline = 'Please pick when you are thinking.';
  if (name.length < 2 || name.length > 160) errors.name = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Please enter a valid email address.';

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    honeypot: Boolean(honeypot),
    qualifies: handRaiseQualifies({ request, timeline, propertyAddress }),
    value: { name, email, phone, propertyAddress, timeline, request, intents, src, issue },
  };
}

export function handRaiseMessage(value) {
  return [
    'PRIME Insiders hand raise.',
    'Request: ' + value.request,
    'Intents: ' + value.intents.join(', '),
    'Timeline: ' + value.timeline,
    value.src ? 'Source: ' + value.src : '',
    value.issue ? 'Issue: ' + value.issue : '',
    'Consent version: ' + HAND_RAISE_VERSION,
  ].filter(Boolean).join('\n');
}
