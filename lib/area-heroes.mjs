// Geographic community heroes use local point-of-interest photos.
// House and property photos stay on asset-class pages, not community hubs.
const HEROES = {
  farms: { src: '/images/homepage/asset-farms.jpg', alt: 'Aerial view of rural acreage photographed by PRIME Media' },
  commercial: { src: '/images/homepage/asset-commercial.jpg', alt: 'Commercial property photographed by PRIME Media' },
  build: { src: '/images/homepage/asset-new-development.jpg', alt: 'New-build model home photographed by PRIME Media' },
  estate: { src: '/images/homepage/asset-luxury.jpg', alt: 'Estate home photographed by PRIME Media' },
  neighbourhood: { src: '/images/homepage/asset-residential.jpg', alt: 'Neighbourhood street photographed by PRIME Media' },
  london: { src: '/images/areas/area-london.jpg', alt: 'Downtown London at night photographed by PRIME Media' },
  waterfront: { src: '/images/areas/area-waterfront.jpg', alt: 'Lake Huron shoreline at sunset photographed by PRIME Media' },
  grandBend: { src: '/images/areas/area-grand-bend.jpg', alt: 'Grand Bend pier at sunset photographed by PRIME Media' },
  portStanley: { src: '/images/areas/area-port-stanley.jpg', alt: 'Port Stanley Main Beach photographed by PRIME Media' },
  byronSpringbank: { src: '/images/communities/poi-byron-springbank.jpg', alt: 'Thames River in Springbank Park, London' },
  oxford: { src: '/images/communities/poi-oxford-county.jpg', alt: 'Oxford County Court House in Woodstock' },
  perth: { src: '/images/communities/poi-perth-county.jpg', alt: 'Ontario Street in downtown Stratford' },
  sarnia: { src: '/images/communities/poi-sarnia.jpg', alt: 'Blue Water Bridge from the Sarnia waterfront' },
  southHuron: { src: '/images/communities/poi-south-huron.jpg', alt: 'Trivitt Memorial Church in Exeter' },
  huron: { src: '/images/communities/poi-huron-county.jpg', alt: 'Goderich Lighthouse on Lake Huron' },
  norfolk: { src: '/images/communities/poi-norfolk-long-point.jpg', alt: 'Erie Beach, Port Dover pier and lighthouse' },
  chatham: { src: '/images/communities/poi-chatham-kent.jpg', alt: 'Rondeau East Pier Lighthouse in Erieau' },
};

const ASSIGNED = {
  byron: 'byronSpringbank',
  oakridge: 'byronSpringbank',
  london: 'london',
  'old-north': 'london',
  masonville: 'london',
  wortley: 'london',
  wortleyville: 'london',
  lucan: 'london',
  ilderton: 'london',
  'ailsa-craig': 'london',
  'middlesex-county': 'byronSpringbank',
  exeter: 'southHuron',
  'south-huron': 'southHuron',
  'huron-county': 'huron',
  'huron-farms': 'farms',
  bayfield: 'huron',
  goderich: 'huron',
  'grand-bend': 'grandBend',
  'lambton-shores': 'grandBend',
  'port-franks': 'grandBend',
  'port-stanley': 'portStanley',
  'elgin-county': 'portStanley',
  'st-thomas': 'portStanley',
  'long-point': 'norfolk',
  'norfolk-county': 'norfolk',
  sarnia: 'sarnia',
  woodstock: 'oxford',
  'oxford-county': 'oxford',
  'perth-county': 'perth',
  'chatham-kent': 'chatham',
};

const WATER = new Set(['waterfront', 'grandBend', 'portStanley', 'huron', 'norfolk', 'chatham', 'sarnia']);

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
  if (
    src.includes('asset-recreational') ||
    src.includes('area-waterfront') ||
    src.includes('area-grand-bend') ||
    src.includes('area-port-stanley') ||
    src.includes('poi-huron-county') ||
    src.includes('poi-norfolk-long-point') ||
    src.includes('poi-chatham-kent') ||
    src.includes('poi-sarnia')
  ) return 'waterfront';
  return 'residential';
}

export function areaHero(key, assetClass = '') {
  const category = imageCategory(assetClass);
  if (category === 'commercial') return HEROES.commercial;
  if (category === 'land') return HEROES.farms;
  const assigned = ASSIGNED[String(key || '').toLowerCase()];
  if (category === 'waterfront') {
    if (String(key || '').toLowerCase() === 'lake-huron') return HEROES.waterfront;
    if (assigned && WATER.has(assigned)) return HEROES[assigned];
    return HEROES.waterfront;
  }
  if (assigned && HEROES[assigned] && assigned !== 'farms' && assigned !== 'commercial' && assigned !== 'waterfront') {
    return HEROES[assigned];
  }
  return HEROES.london;
}
