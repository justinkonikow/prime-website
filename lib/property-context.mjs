// Keep the website's Farm & Land grouping consistent across search, cards and intake.
export function propertyAssetClass(property) {
  const type = String(property.PropertyType || '').toLowerCase();
  const subtype = String(property.PropertySubType || '').toLowerCase();
  if (/farm|agri/.test(type) || /farm|vacant|land/.test(subtype)) return 'farm';
  if (type.includes('commercial')) return 'commercial';
  if (/recreation|cottage|seasonal|vacation/.test(type + ' ' + subtype)) return 'recreational';
  return 'residential';
}
