'use client';

import { confirmedLeadEvent } from '../lib/analytics-events.mjs';

const seen = new Set<string>();

function gtag(name: string, params: Record<string, string>) {
  const send = (window as unknown as { gtag?: (type: string, eventName: string, values: Record<string, string>) => void }).gtag;
  if (typeof send === 'function') send('event', name, params);
}

export function reportConfirmedLead(
  data: { ok?: boolean; testOnly?: boolean; reference?: string },
  fields: { lead_type: string; source_page: string; asset_class?: string; area?: string },
) {
  const event = confirmedLeadEvent(data, fields, seen);
  if (event) gtag(event.name, event.params);
}

export function reportNamedEvent(name: string, params: Record<string, string>) {
  gtag(name, params);
}
