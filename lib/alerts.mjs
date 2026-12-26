import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createFileRecordStore } from './record-store.mjs';
import { acceptLead, validateLead } from './leads.mjs';
import { classifyAssetClass, INTAKE_EMAIL } from './specialist-routing.mjs';
import { recordLeadEvent } from './lead-events.mjs';

const KINDS = ['saved_search', 'watch_property', 'market_update'];
const FREQUENCIES = ['as_they_come', 'weekly_summary', 'call_me', 'instant', 'daily', 'weekly'];

export function normalizeAlert(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid alert.');
  const alertKind = KINDS.includes(raw.alertKind) ? raw.alertKind : 'saved_search';
  const frequency = FREQUENCIES.includes(raw.frequency) ? raw.frequency : 'weekly_summary';
  const lead = validateLead({
    ...raw,
    kind: 'alert',
    name: raw.name || 'PRIME subscriber',
    intent: raw.intent || (alertKind === 'market_update' ? 'general' : 'buy'),
    subject: raw.subject || (alertKind === 'watch_property' ? 'Watch this property' : alertKind === 'market_update' ? 'Area market update' : 'Watch request'),
    frequency,
    consent: raw.consent === true || raw.consent === 'yes',
  });
  const assetClass = classifyAssetClass(lead);
  return { lead, alertKind, frequency, assetClass };
}

export async function saveAlert(raw, { env = process.env, directory = env.LEAD_DIRECTORY || 'data/leads', fetcher = fetch, sendMail, now = Date.now() } = {}) {
  const { lead, alertKind, frequency, assetClass } = normalizeAlert(raw);
  const store = createFileRecordStore({ directory: path.join(directory, 'alerts') });
  await store.ensure();
  const id = randomUUID();
  const record = {
    id,
    createdAt: now,
    email: lead.email,
    alertKind,
    frequency,
    assetClass,
    area: lead.city || '',
    criteria: lead.message || '',
    minPrice: lead.minPrice || '',
    maxPrice: lead.maxPrice || '',
    beds: lead.beds || '',
    acreage: lead.acreage || '',
    sourcePage: lead.sourcePage || '/',
    intake: INTAKE_EMAIL,
    listingId: alertKind === 'watch_property' ? lead.listingId || '' : '',
  };
  await store.writeAtomic('alert-' + id + '.json', JSON.stringify(record));
  let followUpBoss = false;
  let inquiryId = '';
  let leadReceipt = null;
  try {
    const result = await acceptLead({ ...raw, kind: 'alert', name: lead.name, frequency, consent: true, subject: lead.subject, intent: lead.intent }, { env, directory, fetcher, sendMail, now });
    followUpBoss = result.body?.ok === true;
    inquiryId = result.body?.inquiry_id || result.body?.reference || '';
    leadReceipt = result.body || null;
  } catch {
    followUpBoss = false;
  }
  if (!followUpBoss) {
    try { await recordLeadEvent(lead, directory); } catch { /* measurement must not block the saved alert */ }
  }
  return {
    status: 200,
    body: {
      ok: true,
      reference: id,
      inquiry_id: inquiryId || id,
      stored: true,
      followUpBoss,
      first_discovery: leadReceipt?.first_discovery,
      current_inquiry: leadReceipt?.current_inquiry,
      crm_status: leadReceipt?.crm_status,
      testOnly: leadReceipt?.testOnly === true,
      emailed: false,
      recurringEmail: false,
      intake: INTAKE_EMAIL,
    },
  };
}
