// Deterministic Ontario listing coordinates for Map Search.
// Real AMPRE Latitude/Longitude are used only when they fall inside Ontario.
// Missing, null, zero, or out-of-province values resolve from FSA, neighbourhood,
// or city centroids, then a ListingKey micro-offset so shared areas do not stack.

export const ONTARIO_WINDOW = { south: 41.5, north: 56.9, west: -95.2, east: -74.3 };

const CITY_CENTROIDS = {
  london: [42.9849, -81.2453],
  'london south': [42.948, -81.268],
  'middlesex centre': [43.05, -81.45],
  lucan: [43.189, -81.401],
  'lucan biddulph': [43.189, -81.401],
  'north middlesex': [43.15, -81.63],
  strathroy: [42.955, -81.617],
  'strathroy-caradoc': [42.955, -81.617],
  adelaide: [42.99, -81.70],
  'adelaide metcalfe': [42.95, -81.70],
  'thames centre': [42.99, -81.07],
  'southwest middlesex': [42.78, -81.63],
  'lambton shores': [43.20, -81.90],
  sarnia: [42.9745, -82.4066],
  plympton: [43.02, -82.10],
  'plympton-wyoming': [42.95, -82.12],
  wyoming: [42.95, -82.12],
  'st thomas': [42.7777, -81.1827],
  'central elgin': [42.72, -81.18],
  aylmer: [42.773, -80.983],
  bayham: [42.73, -80.78],
  malahide: [42.77, -80.98],
  bluewater: [43.45, -81.60],
  goderich: [43.7417, -81.7134],
  'south huron': [43.37, -81.48],
  'huron east': [43.55, -81.28],
  'central huron': [43.55, -81.50],
  'north huron': [43.80, -81.40],
  ashfield: [43.95, -81.60],
  'ashfield-colborne-wawanosh': [43.95, -81.55],
  howick: [43.90, -81.07],
  morris: [43.85, -81.25],
  'morris-turnberry': [43.85, -81.20],
  dutton: [42.662, -81.503],
  'west elgin': [42.67, -81.55],
  southwold: [42.78, -81.32],
  'chatham-kent': [42.4048, -82.191],
  chatham: [42.4048, -82.191],
  woodstock: [43.1306, -80.7467],
  tillsonburg: [42.8597, -80.7262],
  norwich: [42.988, -80.597],
  ingersoll: [43.0389, -80.8836],
  zorra: [43.15, -80.95],
  'south-west oxford': [42.95, -80.80],
  'blandford-blenheim': [43.23, -80.65],
  'east zorra-tavistock': [43.23, -80.83],
  tavistock: [43.236, -80.839],
  norfolk: [42.83, -80.38],
  'norfolk county': [42.83, -80.38],
  simcoe: [42.837, -80.304],
  delhi: [42.851, -80.500],
  'north perth': [43.73, -80.95],
  listowel: [43.732, -80.953],
  'west perth': [43.47, -81.20],
  mitchell: [43.468, -81.198],
  'perth east': [43.47, -80.95],
  'perth south': [43.30, -81.15],
  stratford: [43.3700, -80.9822],
  'st marys': [43.2586, -81.1414],
  windsor: [42.3149, -83.0364],
  kincardine: [44.176, -81.6366],
  toronto: [43.6532, -79.3832],
  ottawa: [45.4215, -75.6972],
  mississauga: [43.589, -79.6441],
  brampton: [43.7315, -79.7624],
  hamilton: [43.2557, -79.8711],
  kitchener: [43.4516, -80.4925],
  waterloo: [43.4643, -80.5204],
  guelph: [43.5448, -80.2482],
  oakville: [43.4675, -79.6877],
  'st catharines': [43.1594, -79.2469],
  barrie: [44.3894, -79.6903],
  kingston: [44.2312, -76.486],
  sudbury: [46.4917, -80.993],
  'thunder bay': [48.3809, -89.2477],
};

const NEIGHBOURHOODS = {
  byron: [42.958, -81.345],
  lambeth: [42.910, -81.325],
  sunningdale: [43.035, -81.275],
  masonville: [43.025, -81.277],
  wortley: [42.968, -81.256],
  'wortley village': [42.968, -81.256],
  oakridge: [42.948, -81.305],
  'old south': [42.968, -81.245],
  'old north': [42.998, -81.252],
  westmount: [42.955, -81.315],
  'hyde park': [43.005, -81.335],
  'hunt club': [42.948, -81.278],
  'upper richmond village': [42.978, -81.268],
  kilworth: [42.958, -81.400],
  komoka: [42.958, -81.417],
  ilderton: [43.070, -81.417],
  delaware: [42.910, -81.417],
  arva: [43.050, -81.283],
  dorchester: [42.986, -81.068],
  thorndale: [43.100, -81.143],
  'mount brydges': [42.905, -81.485],
  'mt brydges': [42.905, -81.485],
  'grand bend': [43.313, -81.756],
  'port franks': [43.226, -81.907],
  forest: [43.099, -81.997],
  bayfield: [43.561, -81.698],
  exeter: [43.350, -81.479],
  hensall: [43.434, -81.505],
  zurich: [43.422, -81.618],
  'port stanley': [42.666, -81.215],
  belmont: [42.883, -81.087],
  'brights grove': [43.030, -82.245],
  'point edward': [42.993, -82.408],
  'ailsa craig': [43.144, -81.548],
  'park hill': [43.160, -81.685],
  parkhill: [43.160, -81.685],
  newbury: [42.685, -81.798],
  sparta: [42.702, -81.075],
  'port burwell': [42.647, -80.809],
  union: [42.708, -81.208],
  talbotville: [42.812, -81.268],
  springfield: [42.826, -80.938],
  thamesford: [43.061, -81.000],
  drumbo: [43.236, -80.675],
  embro: [43.156, -80.898],
  milverton: [43.565, -80.925],
  corunna: [42.884, -82.434],
  watford: [42.951, -81.880],
  'oil springs': [42.784, -82.122],
  alvinston: [42.826, -81.868],
  dashwood: [43.348, -81.635],
  crediton: [43.291, -81.555],
  kirkton: [43.356, -81.318],
  thedford: [43.163, -81.857],
  arkona: [43.070, -81.835],
  pinery: [43.270, -81.832],
  ipperwash: [43.210, -81.970],
  brussels: [43.743, -81.250],
  auburn: [43.735, -81.528],
  blyth: [43.724, -81.378],
  'turkey point': [42.708, -80.330],
  tilbury: [42.259, -82.431],
  blenheim: [42.337, -81.999],
  ridgetown: [42.441, -81.884],
  bothwell: [42.635, -81.872],
  dresden: [42.586, -82.181],
  erieau: [42.259, -81.916],
  thamesville: [42.548, -81.978],
  wheatley: [42.099, -82.446],
  merlin: [42.247, -82.226],
  'pain court': [42.418, -82.288],
  glencoe: [42.748, -81.711],
  rodney: [42.567, -81.682],
  'west lorne': [42.604, -81.603],
  'port dover': [42.786, -80.203],
  waterford: [42.933, -80.287],
  'port rowan': [42.622, -80.448],
  clinton: [43.617, -81.539],
  seaforth: [43.553, -81.395],
  wingham: [43.888, -81.312],
  petrolia: [42.882, -82.151],
  wallaceburg: [42.593, -82.391],
  leamington: [42.053, -82.600],
  kingsville: [42.038, -82.740],
  amherstburg: [42.102, -83.110],
  tecumseh: [42.314, -82.885],
  lakeshore: [42.30, -82.70],
};

const FSA_CENTROIDS = {
  N5V: [43.018, -81.198],
  N5W: [42.978, -81.198],
  N5X: [43.032, -81.248],
  N5Y: [43.008, -81.218],
  N5Z: [42.968, -81.228],
  N6A: [42.988, -81.248],
  N6B: [42.986, -81.228],
  N6C: [42.968, -81.248],
  N6E: [42.928, -81.228],
  N6G: [43.018, -81.278],
  N6H: [42.958, -81.308],
  N6J: [42.948, -81.278],
  N6K: [42.952, -81.338],
  N6L: [42.908, -81.218],
  N6M: [42.938, -81.198],
  N6N: [42.928, -81.178],
  N6P: [42.918, -81.328],
  N4K: [44.050, -81.000],
  N4L: [43.850, -81.050],
  N4S: [43.140, -80.760],
  N4T: [43.125, -80.740],
  N4V: [43.155, -80.770],
  N4X: [43.258, -81.141],
  N4Z: [42.980, -80.950],
  N5A: [43.370, -80.982],
  N5C: [43.200, -80.980],
  N5H: [42.778, -81.150],
  N5L: [42.770, -80.980],
  N5P: [42.773, -80.983],
  N5R: [42.778, -81.183],
  N7A: [43.742, -81.713],
  N7G: [43.700, -81.550],
  N7L: [42.405, -82.191],
  N7M: [42.390, -82.180],
  N7S: [42.990, -82.380],
  N7T: [42.970, -82.400],
  N7V: [42.950, -82.370],
  N7W: [42.960, -82.350],
  N7X: [42.980, -82.420],
  N8A: [42.040, -82.600],
  N8H: [42.040, -82.740],
  N8M: [42.100, -83.110],
  N8N: [42.300, -82.880],
  N8R: [42.310, -82.900],
  N8S: [42.320, -82.980],
  N8T: [42.320, -82.960],
  N8W: [42.300, -83.000],
  N8X: [42.290, -83.020],
  N8Y: [42.310, -83.010],
  N9A: [42.310, -83.040],
  N9B: [42.300, -83.060],
  N9C: [42.290, -83.050],
  N9E: [42.270, -83.020],
  N9G: [42.280, -82.980],
  N9H: [42.270, -82.960],
  N9J: [42.260, -82.940],
  N9K: [42.050, -82.600],
  N9V: [42.040, -82.450],
  N9Y: [42.050, -82.450],
  N2Z: [44.176, -81.637],
  N0M: [43.20, -81.55],
  N0L: [42.75, -81.55],
  N0J: [42.85, -80.70],
  N0K: [43.50, -81.20],
  M5V: [43.642, -79.395],
  M5A: [43.654, -79.360],
  L6T: [43.740, -79.700],
};

const FSA_PREFIX = {
  N5: [42.99, -81.22],
  N6: [42.97, -81.27],
  N4: [43.20, -80.90],
  N7: [42.90, -82.00],
  N8: [42.28, -82.95],
  N9: [42.28, -83.02],
  N0: [43.10, -81.40],
  N2: [43.50, -80.50],
  N3: [43.40, -80.35],
  M5: [43.65, -79.38],
  M4: [43.70, -79.38],
  L5: [43.59, -79.64],
  L6: [43.70, -79.76],
};

function fold(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[.'’]/g, '')
    .replace(/\bsaint\b/g, 'st')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function round(value) {
  return Math.round(Number(value) * 100000) / 100000;
}

function hashKey(value) {
  const text = String(value || 'listing');
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function validOntarioCoordinate(lat, lng) {
  if (lat == null || lng == null || lat === '' || lng === '') return false;
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  if (latitude === 0 || longitude === 0) return false;
  return latitude >= ONTARIO_WINDOW.south
    && latitude <= ONTARIO_WINDOW.north
    && longitude >= ONTARIO_WINDOW.west
    && longitude <= ONTARIO_WINDOW.east;
}

export function postalFsa(value) {
  const compact = String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-Z]\d[A-Z]/.test(compact) ? compact.slice(0, 3) : '';
}

function lookupName(table, value) {
  const key = fold(value);
  if (!key) return null;
  if (table[key]) return table[key];
  let best = null;
  let bestLength = 0;
  for (const [name, point] of Object.entries(table)) {
    const folded = fold(name);
    if (!folded) continue;
    if (key === folded) return point;
    if ((key.startsWith(folded + ' ') || key.includes(' ' + folded) || key.includes(folded)) && folded.length > bestLength) {
      best = point;
      bestLength = folded.length;
    }
  }
  return best;
}

function longerPlace(neighbourhood, cityPoint, label) {
  if (neighbourhood && cityPoint) {
    const key = fold(label);
    const hood = Object.entries(NEIGHBOURHOODS).find(([, point]) => point === neighbourhood);
    const city = Object.entries(CITY_CENTROIDS).find(([, point]) => point === cityPoint);
    const hoodLen = hood && key.includes(fold(hood[0])) ? fold(hood[0]).length : 0;
    const cityLen = city && key.includes(fold(city[0])) ? fold(city[0]).length : 0;
    return cityLen > hoodLen ? cityPoint : neighbourhood;
  }
  return neighbourhood || cityPoint || null;
}

function centroidFor(row = {}) {
  const region = row.CityRegion || row.region || row.neighbourhood || '';
  const city = row.City || row.city || '';
  const address = row.UnparsedAddress || row.address || '';
  const neighbourhood = lookupName(NEIGHBOURHOODS, region)
    || lookupName(NEIGHBOURHOODS, city)
    || lookupName(NEIGHBOURHOODS, address);
  const cityPoint = lookupName(CITY_CENTROIDS, city) || lookupName(CITY_CENTROIDS, region);
  const named = longerPlace(neighbourhood, cityPoint, region || city);
  if (named) return named;
  const fsa = postalFsa(row.PostalCode || row.postalCode || row.postal);
  if (fsa && FSA_CENTROIDS[fsa]) return FSA_CENTROIDS[fsa];
  if (fsa && FSA_PREFIX[fsa.slice(0, 2)]) return FSA_PREFIX[fsa.slice(0, 2)];
  return CITY_CENTROIDS.london;
}

function offsetPoint(point, listingKey) {
  const hash = hashKey(listingKey);
  const angle = ((hash % 360) * Math.PI) / 180;
  const radius = 0.0035 + ((hash >>> 9) % 16) * 0.00055;
  const lat = point[0] + Math.sin(angle) * radius;
  const lng = point[1] + Math.cos(angle) * radius / Math.max(0.2, Math.cos(point[0] * Math.PI / 180));
  return [lat, lng];
}

export function resolveListingCoordinates(row = {}, { precise = true } = {}) {
  const rawLat = row.Latitude ?? row.lat;
  const rawLng = row.Longitude ?? row.lng;
  if (precise && validOntarioCoordinate(rawLat, rawLng)) {
    return { lat: round(rawLat), lng: round(rawLng), resolved: false };
  }
  const base = centroidFor(row);
  const placed = offsetPoint(base, row.ListingKey || row.listingKey || row.id || row.ListingId || '');
  return { lat: round(placed[0]), lng: round(placed[1]), resolved: true };
}

export function listingInBounds(listing, bounds) {
  if (!bounds) return true;
  const lat = Number(listing && listing.lat);
  const lng = Number(listing && listing.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= bounds.south && lat <= bounds.north && lng >= bounds.west && lng <= bounds.east;
}

const CITY_QUERY_NAMES = {
  london: 'London',
  'st thomas': 'St. Thomas',
  'st marys': 'St. Marys',
  'st catharines': 'St. Catharines',
  sarnia: 'Sarnia',
  strathroy: 'Strathroy',
  'strathroy-caradoc': 'Strathroy-Caradoc',
  woodstock: 'Woodstock',
  ingersoll: 'Ingersoll',
  stratford: 'Stratford',
  tillsonburg: 'Tillsonburg',
  goderich: 'Goderich',
  kincardine: 'Kincardine',
  chatham: 'Chatham',
  'chatham-kent': 'Chatham-Kent',
  windsor: 'Windsor',
  'grand bend': 'Grand Bend',
  bayfield: 'Bayfield',
  'port stanley': 'Port Stanley',
  exeter: 'Exeter',
  lucan: 'Lucan',
  ilderton: 'Ilderton',
  'lambton shores': 'Lambton Shores',
  bluewater: 'Bluewater',
  'central elgin': 'Central Elgin',
  toronto: 'Toronto',
  ottawa: 'Ottawa',
  mississauga: 'Mississauga',
  hamilton: 'Hamilton',
  kitchener: 'Kitchener',
};

export function citiesNearBounds(bounds, pad = 0.28) {
  if (!bounds) return [];
  const centerLat = (bounds.south + bounds.north) / 2;
  const centerLng = (bounds.west + bounds.east) / 2;
  const ranked = [];
  const seen = new Set();
  const consider = (label, point) => {
    if (point[0] < bounds.south - pad || point[0] > bounds.north + pad) return;
    if (point[1] < bounds.west - pad || point[1] > bounds.east + pad) return;
    const name = CITY_QUERY_NAMES[label];
    if (!name || seen.has(name)) return;
    seen.add(name);
    const distance = (point[0] - centerLat) ** 2 + (point[1] - centerLng) ** 2;
    ranked.push({ name, distance });
  };
  for (const [label, point] of Object.entries(CITY_CENTROIDS)) consider(label, point);
  for (const [label, point] of Object.entries(NEIGHBOURHOODS)) consider(label, point);
  return ranked.sort((left, right) => left.distance - right.distance).slice(0, 4).map(item => item.name);
}

export function formatPricePill(price) {
  const value = Number(price);
  if (!Number.isFinite(value) || value <= 0) return 'Price';
  if (value >= 1000000) {
    const millions = value / 1000000;
    const text = millions >= 10 ? String(Math.round(millions)) : millions.toFixed(1).replace(/\.0$/, '');
    return '$' + text + 'M';
  }
  if (value >= 1000) return '$' + Math.round(value / 1000) + 'K';
  return '$' + Math.round(value);
}
