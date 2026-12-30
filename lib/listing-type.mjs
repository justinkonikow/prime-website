const LABELS = {
  residential: 'Homes',
  waterfront: 'Waterfront',
  commercial: 'Commercial',
  land: 'Land',
};

export function listingTypeFor(path, assetClass = '') {
  const raw = String(path || '');
  const url = raw.endsWith('/') ? raw : raw + '/';
  if (url.includes('/residential/')) return 'residential';
  if (url.includes('/commercial/')) return 'commercial';
  if (url === '/waterfront/' || url.includes('/waterfront/')) return 'waterfront';
  if (url.includes('/vacant-land/') || url.includes('/farms')) return 'land';
  if (assetClass === 'commercial') return 'commercial';
  if (assetClass === 'farms_land' || assetClass === 'vacant-land') return 'land';
  if (assetClass === 'waterfront') return 'waterfront';
  return 'residential';
}

export function listingTypeLabel(type) {
  return LABELS[type] || LABELS.residential;
}
