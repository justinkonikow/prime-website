// Editable owner table. Placeholders fall back to Alex Bejenaru until Justin
// names the specialist. Do not invent an email that is not on the roster.
export const BACKUP_SPECIALIST = {
  name: 'Alex Bejenaru',
  email: 'alex@primebrokerage.ca',
  slug: 'alex-bejenaru',
};

export const ASSET_CLASSES = [
  'residential',
  'luxury',
  'waterfront',
  'farms_land',
  'commercial',
  'new_development',
  'seller',
];

export const ROUTING_TABLE = [
  {
    assetClass: 'farms_land',
    area: '*',
    owner: 'Ryan McLean',
    email: 'ryan@primebrokerage.ca',
    slug: 'ryan-mclean',
    placeholder: false,
  },
  {
    assetClass: 'seller',
    area: '*',
    owner: 'Justin Konikow',
    email: 'info@primebrokerage.ca',
    slug: 'justin-konikow',
    placeholder: false,
    note: 'Roster contact is the joint Justin and Shannon card at info@primebrokerage.ca.',
  },
  { assetClass: 'waterfront', area: '*', owner: '', email: '', slug: '', placeholder: true },
  { assetClass: 'commercial', area: '*', owner: '', email: '', slug: '', placeholder: true },
  { assetClass: 'luxury', area: '*', owner: '', email: '', slug: '', placeholder: true },
  { assetClass: 'new_development', area: '*', owner: '', email: '', slug: '', placeholder: true },
  {
    assetClass: 'residential',
    area: '*',
    owner: 'Alex Bejenaru',
    email: 'alex@primebrokerage.ca',
    slug: 'alex-bejenaru',
    placeholder: false,
  },
];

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

export function resolveSpecialist(assetClass, area = '') {
  const wanted = String(area || '').trim().toLowerCase();
  const rows = ROUTING_TABLE.filter(row => row.assetClass === assetClass);
  const specific = rows.find(row => row.area !== '*' && String(row.area).trim().toLowerCase() === wanted);
  const row = specific || rows.find(entry => entry.area === '*');
  if (!row || row.placeholder || !row.owner) {
    return {
      name: BACKUP_SPECIALIST.name,
      email: BACKUP_SPECIALIST.email,
      slug: BACKUP_SPECIALIST.slug,
      assetClass: assetClass || 'residential',
      area: String(area || ''),
      placeholder: true,
    };
  }
  return {
    name: row.owner,
    email: row.email,
    slug: row.slug,
    assetClass,
    area: String(area || ''),
    placeholder: false,
  };
}
