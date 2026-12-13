// Approved PRIME Media already in the repo. The Glendon twilight house stays on the homepage.
const HEROES = {
  farms: { src: '/images/homepage/asset-farms.jpg', alt: 'Aerial view of rural acreage photographed by PRIME Media' },
  shore: { src: '/images/homepage/asset-recreational.jpg', alt: 'Waterfront property at dusk photographed by PRIME Media' },
  commercial: { src: '/images/homepage/asset-commercial.jpg', alt: 'Commercial property photographed by PRIME Media' },
  build: { src: '/images/homepage/asset-new-development.jpg', alt: 'New-build model home photographed by PRIME Media' },
  estate: { src: '/images/homepage/asset-luxury.jpg', alt: 'Estate home photographed by PRIME Media' },
  neighbourhood: { src: '/images/homepage/asset-residential.jpg', alt: 'Neighbourhood street photographed by PRIME Media' },
};

const ASSIGNED = {
  byron: 'estate',
  london: 'commercial',
  exeter: 'build',
  'huron-county': 'neighbourhood',
  'huron-farms': 'farms',
  'grand-bend': 'shore',
  bayfield: 'shore',
  'lake-huron': 'shore',
  'lambton-shores': 'shore',
  'port-stanley': 'shore',
  sarnia: 'commercial',
  'st-thomas': 'neighbourhood',
  woodstock: 'estate',
  lucan: 'build',
};

export function areaHero(key, assetClass = '') {
  const id = String(key || '').toLowerCase();
  const asset = String(assetClass || '').toLowerCase();
  if (asset === 'waterfront') return HEROES.shore;
  if (asset === 'commercial') return HEROES.commercial;
  if (asset === 'vacant-land') return HEROES.farms;
  if (ASSIGNED[id]) return HEROES[ASSIGNED[id]];
  if (/water|shore|bend|bayfield/.test(id)) return HEROES.shore;
  if (/farm|huron|land/.test(id)) return HEROES.farms;
  const names = Object.keys(HEROES);
  let hash = 0;
  for (const char of id) hash = (hash + char.charCodeAt(0)) % names.length;
  return HEROES[names[hash]];
}
