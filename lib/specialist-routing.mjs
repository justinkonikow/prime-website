// Area labels are for page copy and lead tags. They do not assign an owner.
// Every website lead goes to PRIME intake at info@primebrokerage.ca.
export const INTAKE_EMAIL = 'info@primebrokerage.ca';

export const ASSET_CLASSES = [
  'residential',
  'luxury',
  'waterfront',
  'farms_land',
  'commercial',
  'new_development',
  'seller',
];

export const AREA_LABELS = {
  residential: 'Residential',
  luxury: 'Luxury',
  waterfront: 'Waterfront',
  farms_land: 'Farms & land',
  commercial: 'Commercial',
  new_development: 'New development',
  seller: 'Sellers',
};

export function classifyAssetClass(lead) {
  if (!lead || typeof lead !== 'object') return 'residential';
  if (lead.kind === 'recruiting' || lead.intent === 'recruiting') return 'residential';
  if (lead.assetClass === 'seller' || lead.kind === 'walkthrough' || lead.kind === 'seller' || lead.intent === 'sell') return 'seller';
  if (ASSET_CLASSES.includes(lead.assetClass)) return lead.assetClass;
  if (lead.asset === 'farm' || lead.asset === 'land') return 'farms_land';
  if (lead.asset === 'commercial') return 'commercial';
  if (lead.asset === 'recreational') return 'waterfront';
  return 'residential';
}

export function specialistArea(assetClass) {
  return {
    label: AREA_LABELS[assetClass] || 'PRIME',
    email: INTAKE_EMAIL,
    contact: 'PRIME intake',
  };
}
