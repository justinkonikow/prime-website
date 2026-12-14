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
  london: 'neighbourhood',
  exeter: 'build',
  'huron-county': 'neighbourhood',
  'huron-farms': 'farms',
  'lake-huron': 'shore',
  'grand-bend': 'shore',
  bayfield: 'estate',
  'lambton-shores': 'neighbourhood',
  'port-stanley': 'commercial',
  'port-franks': 'build',
  'long-point': 'farms',
  sarnia: 'neighbourhood',
  'st-thomas': 'neighbourhood',
  woodstock: 'estate',
  lucan: 'build',
  ilderton: 'farms',
  'ailsa-craig': 'estate',
  'elgin-county': 'neighbourhood',
  'middlesex-county': 'estate',
  'oxford-county': 'farms',
  'perth-county': 'commercial',
  'norfolk-county': 'build',
  'chatham-kent': 'shore',
};

const HOUSE = new Set(['estate', 'neighbourhood', 'build']);

export function imageCategory(assetClass = '') {
  const asset = String(assetClass || '').toLowerCase();
  if (asset === 'commercial') return 'commercial';
  if (asset === 'waterfront' || asset === 'recreational') return 'waterfront';
  if (asset === 'vacant-land' || asset === 'farms_land' || asset === 'land' || asset === 'farm') return 'land';
  return 'residential';
}

export function heroCategory(hero) {
  const src = String(hero && hero.src || '');
  if (src.includes('asset-commercial')) return 'commercial';
  if (src.includes('asset-recreational')) return 'waterfront';
  if (src.includes('asset-farms')) return 'land';
  return 'residential';
}

export function areaHero(key, assetClass = '') {
  const category = imageCategory(assetClass);
  if (category === 'commercial') return HEROES.commercial;
  if (category === 'waterfront') return HEROES.shore;
  if (category === 'land') return HEROES.farms;
  const assigned = ASSIGNED[String(key || '').toLowerCase()];
  if (HOUSE.has(assigned)) return HEROES[assigned];
  return HEROES.neighbourhood;
}
