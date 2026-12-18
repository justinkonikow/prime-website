import { allPages } from './seo-catalog.mjs';

const ASSET_LABEL = {
  residential: 'homes',
  waterfront: 'waterfront',
  commercial: 'commercial',
  'vacant-land': 'land',
};

const TYPE_PAGES = [
  { path: '/residential/', label: 'Homes', group: 'Property types' },
  { path: '/waterfront/', label: 'Waterfront', group: 'Property types' },
  { path: '/recreational/', label: 'Recreational', group: 'Property types' },
  { path: '/commercial/', label: 'Commercial', group: 'Property types' },
];

function labelFor(page) {
  if (page.path === '/london/byron/') return 'Byron, London';
  if (page.path === '/goderich/waterfront/') return 'Goderich waterfront';
  if (page.pageTemplate === 'community_hub' || page.pageType === 'Neighbourhood') return page.communityName;
  const kind = ASSET_LABEL[page.assetClass] || 'property';
  return page.communityName + ' ' + kind;
}

function isPublishedArea(page) {
  if (!page || page.priority === 'HOLD') return false;
  if (page.pageTemplate === 'community_hub' || page.pageTemplate === 'community_asset') return true;
  return page.pageType === 'Neighbourhood';
}

export function publishedAreaPages() {
  const catalog = allPages().filter(isPublishedArea).map(page => ({
    path: page.path,
    label: labelFor(page),
    group: page.communityName || 'Areas',
  }));
  const seen = new Set(catalog.map(page => page.path));
  return catalog.concat(TYPE_PAGES.filter(page => !seen.has(page.path)));
}

export function publishedAreaGroups() {
  const groups = new Map();
  for (const page of publishedAreaPages()) {
    const list = groups.get(page.group) || [];
    list.push(page);
    groups.set(page.group, list);
  }
  const names = [...groups.keys()].sort((left, right) => {
    if (left === 'Property types') return -1;
    if (right === 'Property types') return 1;
    return left.localeCompare(right, 'en');
  });
  return names.map(name => ({
    name,
    pages: groups.get(name).slice().sort((left, right) => left.label.localeCompare(right.label, 'en') || left.path.localeCompare(right.path)),
  }));
}
