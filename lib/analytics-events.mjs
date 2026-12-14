const BLOCKED = /@|\$[0-9]|street|postal|listingkey/i;

export function confirmedLeadEvent(data, fields, seen = new Set()) {
  if (!data || data.ok !== true || data.testOnly === true) return null;
  const reference = typeof data.reference === 'string' ? data.reference : '';
  if (!reference || seen.has(reference)) return null;
  const params = {
    lead_type: String(fields.lead_type || ''),
    source_page: String(fields.source_page || '').split('?')[0],
    asset_class: String(fields.asset_class || ''),
    area: String(fields.area || ''),
  };
  if (BLOCKED.test(JSON.stringify(params))) return null;
  seen.add(reference);
  return { name: 'generate_lead', params };
}
