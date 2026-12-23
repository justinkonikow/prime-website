import { BROKERAGE, OFFICE_LINE, PHONE_DISPLAY, SESSION_FOLLOW_UP, VALUE_RANGE_PROMISE, timelineByValue } from './seller-copy.mjs';
import { titleCaseAddress } from './address-case.mjs';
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
    'The PRIME Team',
    BROKERAGE,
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
  if (timeline?.value === '0-3') return '';
  if (timeline?.value === '3-12') {
    if (lead.preferredTime) return 'Your call is booked for ' + lead.preferredTime + '. If that time stops working, just reply to this email.';
    return 'Pick a time for your free PRIME Pricing Strategy Session here: ' + site + '/home-valuation/';
  }
  return 'Reply to this email if you would like to talk with a specialist.';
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
  let checklist = '';
  if (!seller) {
    try { checklist = checklistPlain(readChecklist('buyer-checklist.md')); } catch { checklist = ''; }
  }
  const lines = seller ? sellerLines(lead, name, site) : buyerLines(lead, name);
  if (!seller) {
    lines.push('', 'Your checklist: ' + site + '/buyer-checklist/');
    if (checklist) lines.push('', checklist);
  }
  const foot = footer(seller ? 'for a home value range' : 'to watch for properties').map(line => line === 'UNSUBSCRIBE' ? '' : line);
  // Rebuild the legal line with the real unsubscribe URL.
  foot[foot.length - 1] = "You're getting this email because you asked " + BROKERAGE + ' ' + (seller ? 'for a home value range' : 'to watch for properties') + '. Unsubscribe: ' + unsubscribe + ' · ' + BROKERAGE + ', ' + OFFICE_LINE + '.';
  const text = lines.concat(foot).join('\n');
  const subject = seller
    ? 'Got it, ' + name + '. Your value range is on its way'
    : "We're watching " + (lead.city || 'properties') + ' for you, ' + name;
  const sellerTimeline = timelineByValue(lead.timeline);
  const preview = seller
    ? (sellerTimeline && sellerTimeline.value !== 'curious' ? SESSION_FOLLOW_UP : VALUE_RANGE_PROMISE)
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
  const rawAddress = lead.propertyAddress || lead.listingAddr || '';
  const address = rawAddress ? titleCaseAddress(rawAddress) : 'your property';
  const timeline = timelineByValue(lead.timeline);
  const lines = [
    'Hi ' + name + ',',
    '',
    'Thanks for asking about ' + address + '. Your request is with the PRIME team, and a real person is on it.',
    '',
    timeline && timeline.value !== 'curious' ? SESSION_FOLLOW_UP : VALUE_RANGE_PROMISE,
  ];
  const next = timeline && timeline.value !== 'curious' && timeline.value !== '0-3' ? sellerNext(lead, site) : '';
  if (next) lines.push('', next);
  lines.push('', 'Have recent renovations, upgrades, or a target timeline in mind? Just hit reply and let us know so we can dial in your numbers.');
  lines.push('', 'Questions? Reply to this email or call ' + PHONE_DISPLAY + '.');
  return lines;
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
