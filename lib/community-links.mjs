const TYPE_LABELS = {
  residential: 'Homes',
  waterfront: 'Waterfront',
  'vacant-land': 'Vacant land',
  commercial: 'Commercial',
};

const EXTRA = {
  london: [
    { href: '/areas/byron/', label: 'Byron homes' },
    { href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' },
    { href: '/areas/huron-county-farms/', label: 'Huron County farms' },
  ],
  'huron-county': [
    { href: '/areas/huron-county-farms/', label: 'Huron County farms' },
    { href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' },
    { href: '/areas/byron/', label: 'Byron homes' },
  ],
  'grand-bend': [{ href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' }],
  bayfield: [{ href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' }],
  exeter: [{ href: '/areas/huron-county-farms/', label: 'Huron County farms' }],
};

const FALLBACK = [
  { href: '/areas/byron/', label: 'Byron homes' },
  { href: '/areas/lake-huron-waterfront/', label: 'Lake Huron waterfront' },
  { href: '/areas/huron-county-farms/', label: 'Huron County farms' },
  { href: '/farms/', label: 'Farms and land' },
  { href: '/waterfront/', label: 'Waterfront' },
  { href: '/commercial/', label: 'Commercial' },
];

function dedupe(links, current) {
  const seenHref = new Set();
  const seenLabel = new Set();
  return links.filter(link => {
    if (!link || link.href === current) return false;
    const label = link.label.toLowerCase();
    if (seenHref.has(link.href) || seenLabel.has(label)) return false;
    seenHref.add(link.href);
    seenLabel.add(label);
    return true;
  });
}

export function communityTypeLinks(page, pages, allowed) {
  const known = new Set((pages || []).map(item => item.path));
  const prefix = '/' + page.community + '/';
  const fromCatalog = Object.entries(TYPE_LABELS).map(([asset, label]) => {
    const href = prefix + asset + '/';
    if (!known.has(href)) return null;
    if (allowed && !allowed.has(href)) return null;
    return { href, label: (page.communityName || 'Area') + ' ' + label.toLowerCase() };
  }).filter(Boolean);
  const extra = EXTRA[page.community] || [];
  const links = dedupe([...fromCatalog, ...extra], page.path);
  return links.length ? links : dedupe(FALLBACK, page.path);
}
