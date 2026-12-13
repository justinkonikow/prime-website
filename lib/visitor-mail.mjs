import { BROKERAGE, OFFICE_LINE, PHONE_DISPLAY, timelineByValue } from './seller-copy.mjs';
import { checklistPlain, readChecklist } from './checklist-render.mjs';

const INBOX = 'info@primebrokerage.ca';

function origin(env = process.env) {
  const value = String(env.SITE_ORIGIN || env.PUBLIC_ORIGIN || 'https://www.primebrokerage.ca').replace(/\/$/, '');
  return value.startsWith('https://') ? value : 'https://www.primebrokerage.ca';
}

function firstName(lead) {
  return String(lead.name || '').replace(/[\r\n]/g, ' ').trim().split(/\s+/)[0] || 'there';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function footer(reason) {
  return [
    '',
    'The PRIME team',
    BROKERAGE,
    'Locally owned · Global reach',
    'Better pricing · Better marketing · Better negotiation · Better results',
    PHONE_DISPLAY + ' · ' + INBOX + ' · primebrokerage.ca',
    '',
    "You're getting this email because you asked " + BROKERAGE + ' ' + reason + '. Unsubscribe: ' + 'UNSUBSCRIBE' + ' · ' + BROKERAGE + ', ' + OFFICE_LINE + '.',
  ];
}

function isSalesRequest(lead) {
  return /ask for recent|recent .+ sales/i.test(String(lead.subject || '') + ' ' + String(lead.message || ''));
}

function sellerKind(lead) {
  return lead.kind === 'walkthrough' || lead.kind === 'seller';
}

function buyerKind(lead) {
  if (lead.kind === 'alert' || lead.kind === 'showing') return true;
  return lead.kind === 'info' && !isSalesRequest(lead);
}

function sellerNext(lead, site) {
  const timeline = timelineByValue(lead.timeline);
  if (timeline?.value === '0-3') {
    return "We'll call you today during business hours (or first thing the next business day) to answer questions and set up your free PRIME Pricing Strategy Session.";
  }
  if (timeline?.value === '3-12') {
    if (lead.preferredTime) return 'Your call is booked for ' + lead.preferredTime + '. If that time stops working, just reply to this email.';
    return 'Pick a time for your free PRIME Pricing Strategy Session here: ' + site + '/home-valuation/';
  }
  return "Every month you'll get a short home value update for your area. No calls unless you ask.";
}

function propertyPhrase(lead) {
  const type = lead.asset === 'farm' || lead.asset === 'land' ? 'farms' : lead.asset === 'commercial' ? 'commercial property' : lead.asset === 'recreational' ? 'waterfront and cottages' : 'homes';
  const area = lead.city || 'your area';
  const price = (lead.minPrice || lead.maxPrice) ? ' in your price range' : '';
  return { type, area, price };
}

export function visitorMessage(lead, env = process.env) {
  if (!lead || typeof lead !== 'object') return null;
  if (!sellerKind(lead) && !buyerKind(lead)) return null;
  const site = origin(env);
  const name = firstName(lead);
  const unsubscribe = site + '/unsubscribe/';
  const seller = sellerKind(lead);
  const checklistName = seller ? 'seller-prep-checklist.md' : 'buyer-checklist.md';
  const checklistPath = seller ? '/seller-prep-checklist/' : '/buyer-checklist/';
  let checklist = '';
  try { checklist = checklistPlain(readChecklist(checklistName)); } catch { checklist = ''; }
  const lines = seller ? sellerLines(lead, name, site) : buyerLines(lead, name);
  lines.push('', 'Your checklist: ' + site + checklistPath);
  if (checklist) lines.push('', checklist);
  const foot = footer(seller ? 'for a home value range' : 'to watch for properties').map(line => line === 'UNSUBSCRIBE' ? '' : line);
  // Rebuild the legal line with the real unsubscribe URL.
  foot[foot.length - 1] = "You're getting this email because you asked " + BROKERAGE + ' ' + (seller ? 'for a home value range' : 'to watch for properties') + '. Unsubscribe: ' + unsubscribe + ' · ' + BROKERAGE + ', ' + OFFICE_LINE + '.';
  const text = lines.concat(foot).join('\n');
  const subject = seller
    ? 'Got it, ' + name + '. Your value range is on its way'
    : "We're watching " + (lead.city || 'properties') + ' for you, ' + name;
  const preview = seller
    ? "Here's what happens next, plus your free Seller Prep Checklist."
    : 'A PRIME specialist will hand-pick matches and email them to you.';
  return {
    to: lead.email,
    from: { name: BROKERAGE, address: INBOX },
    replyTo: { name: BROKERAGE, address: INBOX },
    subject,
    text,
    html: '<div style="display:none;max-height:0;overflow:hidden">' + escapeHtml(preview) + '</div>' + text.split('\n').map(line => '<p>' + escapeHtml(line) + '</p>').join(''),
  };
}

function sellerLines(lead, name, site) {
  const address = lead.propertyAddress || lead.listingAddr || 'your property';
  return [
    'Hi ' + name + ',',
    '',
    'Thanks for asking about ' + address + '. Your request is with the PRIME team, and a real person is on it.',
    '',
    'What happens next',
    '1. Within one business day, a PRIME specialist will email you a value range for your property, based on recent comparable sales, what\'s competing with it today, and what you told us.',
    '2. ' + sellerNext(lead, site),
    '3. Whenever you\'re ready, book your free PRIME Pricing Strategy Session: a proper opinion of value plus a plan to sell for top dollar. ' + site + '/home-valuation/',
    '',
    'Your free Seller Prep Checklist is included below. It covers the paperwork buyers ask for, what\'s worth fixing, and what to leave alone. (Skip the big renovations until we talk.)',
    '',
    'Questions? Reply to this email or call ' + PHONE_DISPLAY + '.',
  ];
}

function buyerLines(lead, name) {
  const { type, area, price } = propertyPhrase(lead);
  return [
    'Hi ' + name + ',',
    '',
    'Thanks for asking us to watch ' + area + ' for ' + type + price + '. Your request is with the PRIME team.',
    '',
    'What happens next',
    '1. A PRIME specialist reviews your request and starts looking for matches, usually within one business day.',
    "2. We email you properties that fit, picked by a person who knows the area, including new listings as they come up. (These aren't automated alerts. Someone actually looks.)",
    '3. Want to see one? Reply to any email or call ' + PHONE_DISPLAY + ", and we'll set up a showing.",
    '',
    'Worth knowing before you buy in ' + area,
    '- Homes: Ask about the street and the school catchment, not just the house.',
    "- Waterfront and cottages: Confirm the documented shoreline access, whether it's year-round, and whether it's on municipal services or a well and septic.",
    '- Farms: Ask for the tile drainage map, the soil types and the buildings list before you fall in love with the view.',
    '- Commercial: Start with the zoning and the leases, then the building.',
    '',
    "Free with this email: the PRIME Buyer's First-Conversation Checklist is included below. It covers what to have ready, from your mortgage pre-approval to the questions to ask on every showing.",
    '',
    'Talk soon,',
  ];
}
