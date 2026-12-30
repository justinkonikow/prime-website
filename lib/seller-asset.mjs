// Map a seller property type onto the lead and analytics asset class.
// Safe to import from client components: no secrets and no I/O.

import { valuationType } from './seller-copy.mjs';

const LABEL_ALIASES = {
  detached: 'house',
  house: 'house',
  residential: 'house',
  condo: 'condo',
  'condo or townhouse': 'condo',
  townhouse: 'condo',
  waterfront: 'cottage',
  'cottage or waterfront': 'cottage',
  cottage: 'cottage',
  farm: 'farm',
  'farm / rural': 'farm',
  'farm or land': 'farm',
  rural: 'farm',
  land: 'farm',
  'land / lot': 'farm',
  lot: 'farm',
  commercial: 'commercial',
  'commercial or investment': 'commercial',
  other: 'other',
};

export function sellerPropertyType(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (LABEL_ALIASES[raw]) return LABEL_ALIASES[raw];
  return valuationType(value);
}

export function sellerAssetClass(value) {
  const type = sellerPropertyType(value);
  if (type === 'cottage') return 'waterfront';
  if (type === 'farm') return 'farms_land';
  if (type === 'commercial') return 'commercial';
  return 'residential';
}

export function sellerAsset(value) {
  const type = sellerPropertyType(value);
  if (type === 'farm') return 'farm';
  if (type === 'commercial') return 'commercial';
  if (type === 'cottage') return 'recreational';
  return 'residential';
}
