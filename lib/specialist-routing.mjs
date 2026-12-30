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
  if (ASSET_CLASSES.includes(lead.assetClass) && lead.assetClass !== 'seller') return lead.assetClass;
  if (lead.assetClass === 'seller' || lead.kind === 'walkthrough' || lead.kind === 'seller' || lead.intent === 'sell') return 'seller';
  if (lead.asset === 'farm' || lead.asset === 'land') return 'farms_land';
  if (lead.asset === 'commercial') return 'commercial';
  if (lead.asset === 'recreational') return 'waterfront';
  return 'residential';
}

const AREA_CONTACTS = {
  farms_land: 'A PRIME farm and land specialist',
  commercial: 'A PRIME commercial specialist',
  waterfront: 'A PRIME waterfront specialist',
  luxury: 'The PRIME team',
  new_development: 'The PRIME team',
  seller: 'The PRIME team',
  residential: 'The PRIME team',
};

export function specialistArea(assetClass) {
  return {
    label: AREA_LABELS[assetClass] || 'PRIME',
    email: INTAKE_EMAIL,
    contact: AREA_CONTACTS[assetClass] || 'The PRIME team',
  };
}
