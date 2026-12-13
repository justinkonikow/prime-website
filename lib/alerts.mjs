import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createFileRecordStore } from './record-store.mjs';
import { acceptLead, deliveryConfiguration, validateLead } from './leads.mjs';
import { classifyAssetClass, resolveSpecialist } from './specialist-routing.mjs';
import { recordLeadEvent } from './lead-events.mjs';
import { createMailTransport } from './mail-transport.mjs';

const KINDS = ['saved_search', 'watch_property', 'market_update'];
const FREQUENCIES = ['instant', 'daily', 'weekly'];

export function normalizeAlert(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid alert.');
  const alertKind = KINDS.includes(raw.alertKind) ? raw.alertKind : 'saved_search';
  const frequency = FREQUENCIES.includes(raw.frequency) ? raw.frequency : 'weekly';
  const lead = validateLead({
    ...raw,
    kind: 'alert',
    name: raw.name || 'PRIME subscriber',
    intent: raw.intent || (alertKind === 'market_update' ? 'general' : 'buy'),
    subject: raw.subject || (alertKind === 'watch_property' ? 'Watch this property' : alertKind === 'market_update' ? 'Area market update' : 'Saved search'),
    frequency,
    consent: raw.consent === true || raw.consent === 'yes',
  });
  const assetClass = classifyAssetClass(lead);
  const specialist = resolveSpecialist(assetClass, lead.city || '');
  return { lead, alertKind, frequency, assetClass, specialist };
}

export async function saveAlert(raw, { env = process.env, directory = env.LEAD_DIRECTORY || 'data/leads', fetcher = fetch, sendMail, now = Date.now() } = {}) {
  const { lead, alertKind, frequency, assetClass, specialist } = normalizeAlert(raw);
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
    sourcePage: lead.sourcePage || '/',
    specialist: specialist.name,
    placeholder: specialist.placeholder,
    listingId: alertKind === 'watch_property' ? lead.listingId || '' : '',
  };
  await store.writeAtomic('alert-' + id + '.json', JSON.stringify(record));
  let followUpBoss = false;
  try {
    const result = await acceptLead({ ...raw, kind: 'alert', name: lead.name, frequency, consent: true, subject: lead.subject, intent: lead.intent }, { env, directory, fetcher, sendMail, now });
    followUpBoss = result.body?.ok === true;
  } catch {
    followUpBoss = false;
  }
  if (!followUpBoss) {
    try { await recordLeadEvent(lead, directory); } catch { /* measurement must not block the saved alert */ }
  }
  const config = deliveryConfiguration(env);
  let emailed = false;
  if (config.email && !config.testMode && emailReady(env)) {
    try {
      const transport = createMailTransport(env);
      const result = await transport.sendMail({
        to: lead.email,
        from: { name: 'PRIME Website', address: env.MAIL_FROM },
        subject: 'PRIME saved your alert',
        text: [
          'PRIME saved this alert request.',
          'What it covers: ' + (record.criteria || 'the criteria you sent'),
          'Area: ' + (record.area || 'not specified'),
          'Frequency requested: ' + frequency,
          'A specialist will follow up. Recurring listing emails are not sent from the website yet.',
          'Call 519 473 9992 if you need help sooner.',
        ].join('\n'),
      });
      emailed = Boolean(result);
    } catch {
      emailed = false;
    }
  }
  return {
    status: 200,
    body: {
      ok: true,
      reference: id,
      stored: true,
      followUpBoss,
      emailed,
      recurringEmail: false,
      specialist: specialist.name,
      placeholder: specialist.placeholder,
    },
  };
}

function emailReady(env) {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.MAIL_FROM);
}
