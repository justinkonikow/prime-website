import fs from 'node:fs/promises';
import path from 'node:path';
import { classifyAssetClass, resolveSpecialist } from './specialist-routing.mjs';

const TYPES = {
  showing: 'showing_request',
  info: 'question',
  walkthrough: 'value_request',
  seller: 'value_request',
  alert: 'alert_signup',
};

export function leadMeasurement(lead) {
  const type = TYPES[lead && lead.kind];
  if (!type) return null;
  const assetClass = classifyAssetClass(lead);
  const specialist = resolveSpecialist(assetClass, lead.city || '');
  return {
    at: new Date().toISOString(),
    type,
    sourcePage: String(lead.sourcePage || '/').slice(0, 200),
    assetClass,
    area: String(lead.city || '').slice(0, 120),
    specialist: specialist.name,
  };
}

export async function recordLeadEvent(lead, directory) {
  const event = leadMeasurement(lead);
  if (!event) return null;
  const root = directory || process.env.LEAD_DIRECTORY || 'data/leads';
  await fs.mkdir(root, { recursive: true, mode: 0o700 });
  await fs.appendFile(path.join(root, 'lead-events.jsonl'), JSON.stringify(event) + '\n', { mode: 0o600 });
  return event;
}
