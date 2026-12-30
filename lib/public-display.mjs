export function isExpiredRecord(row) {
  const standard = String(row && (row.StandardStatus || row.status) || '');
  const mls = String(row && (row.MlsStatus || row.mlsStatus) || '');
  return /expired/i.test(standard) || /expired/i.test(mls);
}

export function publicStreet(row) {
  if (!row || row.InternetAddressDisplayYN !== true) return null;
  const value = row.UnparsedAddress ?? row.address ?? null;
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}
