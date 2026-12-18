const HUB_SLUGS = new Set([
  'grand-bend',
  'lambton-shores',
  'bayfield',
  'huron-county',
  'long-point',
  'port-franks',
  'exeter',
  'london',
  'sarnia',
  'st-thomas',
  'port-stanley',
  'elgin-county',
  'middlesex-county',
  'oxford-county',
  'perth-county',
  'norfolk-county',
  'chatham-kent',
  'lucan',
  'ilderton',
  'ailsa-craig',
]);

const EXTRA = {
  byron: '/london/byron/',
  goderich: '/goderich/waterfront/',
};

export function areaSlug(name) {
  return String(name || '').trim().toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function areaWatchHref(area) {
  const name = String(area || '').trim();
  if (!name) return '/alerts/';
  const slug = areaSlug(name);
  if (EXTRA[slug]) return EXTRA[slug] + '#area-alert';
  if (HUB_SLUGS.has(slug)) return '/' + slug + '/#area-alert';
  return '/alerts/?area=' + encodeURIComponent(name);
}
