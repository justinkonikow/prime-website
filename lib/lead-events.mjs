import fs from 'node:fs/promises';
import path from 'node:path';
import { classifyAssetClass, INTAKE_EMAIL } from './specialist-routing.mjs';

const TYPES = {
  showing: 'showing_request',
  walkthrough: 'valuation_finish',
  seller: 'valuation_finish',
  alert: 'watch_request',
};

function eventBody(type, lead) {
  const given = lead && lead.assetClass ? String(lead.assetClass) : '';
  const assetClass = given || (lead && lead.kind ? classifyAssetClass(lead) : '');
  return {
    at: new Date().toISOString(),
    type,
    sourcePage: String((lead && lead.sourcePage) || '/').slice(0, 200),
    assetClass: String(assetClass || '').slice(0, 80),
    area: String((lead && lead.city) || '').slice(0, 120),
    intake: INTAKE_EMAIL,
  };
}

export function leadMeasurement(lead) {
  if (!lead || typeof lead !== 'object') return null;
  let type = TYPES[lead.kind] || '';
  if (lead.kind === 'info') {
    const text = String(lead.subject || '') + ' ' + String(lead.message || '');
    type = /ask for recent|recent .+ sales/i.test(text) ? 'ask_for_sales' : 'specialist_form';
  }
  if (!type) return null;
  return eventBody(type, lead);
}

export function interactionMeasurement(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = raw.type === 'call_tap' || raw.type === 'valuation_start' ? raw.type : '';
  if (!type) return null;
  return eventBody(type, {
    sourcePage: raw.sourcePage,
    assetClass: raw.assetClass,
    city: raw.area,
  });
}

async function appendEvent(event, directory) {
  if (!event) return null;
  const root = directory || process.env.LEAD_DIRECTORY || 'data/leads';
  await fs.mkdir(root, { recursive: true, mode: 0o700 });
  await fs.appendFile(path.join(root, 'lead-events.jsonl'), JSON.stringify(event) + '\n', { mode: 0o600 });
  return event;
}

export async function recordLeadEvent(lead, directory) {
  return appendEvent(leadMeasurement(lead), directory);
}

export async function recordInteraction(raw, directory) {
  return appendEvent(interactionMeasurement(raw), directory);
}
