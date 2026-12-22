// Approved PRIME Media already in the repo. The Glendon twilight house stays on the homepage.
const HEROES = {
  farms: { src: '/images/homepage/asset-farms.jpg', alt: 'Aerial view of rural acreage photographed by PRIME Media' },
  commercial: { src: '/images/homepage/asset-commercial.jpg', alt: 'Commercial property photographed by PRIME Media' },
  build: { src: '/images/homepage/asset-new-development.jpg', alt: 'New-build model home photographed by PRIME Media' },
  estate: { src: '/images/homepage/asset-luxury.jpg', alt: 'Estate home photographed by PRIME Media' },
  neighbourhood: { src: '/images/homepage/asset-residential.jpg', alt: 'Neighbourhood street photographed by PRIME Media' },
  byron: { src: '/images/areas/area-byron.jpg', alt: 'Byron home photographed by PRIME Media' },
  london: { src: '/images/areas/area-london.jpg', alt: 'Downtown London streetscape photographed by PRIME Media' },
  waterfront: { src: '/images/areas/area-waterfront.jpg', alt: 'Lake Huron shoreline at sunset photographed by PRIME Media' },
  grandBend: { src: '/images/areas/area-grand-bend.jpg', alt: 'Grand Bend beach and pier at sunset photographed by PRIME Media' },
  portStanley: { src: '/images/areas/area-port-stanley.jpg', alt: 'Port Stanley Main Beach photographed by PRIME Media' },
};

const ASSIGNED = {
  byron: 'byron',
  london: 'london',
  'old-north': 'london',
  masonville: 'london',
  oakridge: 'byron',
  wortley: 'london',
  wortleyville: 'london',
  exeter: 'build',
  'huron-county': 'waterfront',
  'huron-farms': 'farms',
  'lake-huron': 'waterfront',
  'grand-bend': 'grandBend',
  bayfield: 'waterfront',
  'lambton-shores': 'grandBend',
  'port-stanley': 'portStanley',
  'port-franks': 'waterfront',
  'long-point': 'portStanley',
  sarnia: 'neighbourhood',
  'st-thomas': 'london',
  woodstock: 'estate',
  lucan: 'build',
  ilderton: 'byron',
  'ailsa-craig': 'estate',
  'elgin-county': 'portStanley',
  'middlesex-county': 'byron',
  'oxford-county': 'farms',
  'perth-county': 'neighbourhood',
  'norfolk-county': 'portStanley',
  'chatham-kent': 'waterfront',
};

const WATER = new Set(['waterfront', 'grandBend', 'portStanley']);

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
  if (src.includes('asset-farms')) return 'land';
  if (src.includes('asset-recreational') || src.includes('area-waterfront') || src.includes('area-grand-bend') || src.includes('area-port-stanley')) return 'waterfront';
  return 'residential';
}

export function areaHero(key, assetClass = '') {
  const category = imageCategory(assetClass);
  if (category === 'commercial') return HEROES.commercial;
  if (category === 'land') return HEROES.farms;
  const assigned = ASSIGNED[String(key || '').toLowerCase()];
  if (category === 'waterfront') {
    if (assigned && WATER.has(assigned)) return HEROES[assigned];
    return HEROES.waterfront;
  }
  if (assigned && HEROES[assigned] && assigned !== 'farms' && assigned !== 'commercial') return HEROES[assigned];
  return HEROES.london;
}
