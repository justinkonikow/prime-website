import { MAJOR_MARKETS } from './community-markets.mjs';

const SUFFIXES = ['ontario', 'canada', 'on'];

export const SOUTHWEST_CITIES = [
  'London', 'Middlesex Centre', 'Middlesex', 'Lucan', 'North Middlesex', 'Strathroy', 'Strathroy-Caradoc',
  'Adelaide', 'Adelaide Metcalfe', 'Thames Centre', 'Southwest Middlesex', 'Lambton Shores', 'Sarnia',
  'Plympton', 'Plympton-Wyoming', 'St. Thomas', 'St Thomas', 'Central Elgin', 'Aylmer', 'Bayham',
  'Malahide', 'Bluewater', 'Goderich', 'South Huron', 'Huron East', 'Central Huron', 'North Huron',
  'Ashfield', 'Ashfield-Colborne-Wawanosh', 'Howick', 'Morris', 'Morris-Turnberry', 'Dutton',
  'West Elgin', 'Southwold', 'Chatham-Kent', 'Chatham', 'Woodstock', 'Tillsonburg', 'Norwich',
  'Ingersoll', 'Zorra', 'South-West Oxford', 'Blandford-Blenheim', 'East Zorra-Tavistock', 'Norfolk',
  'Norfolk County', 'North Perth', 'West Perth', 'Perth East', 'Perth South', 'Stratford', 'St. Marys',
  'St Marys',
];

const EXTRA_CITIES = ['Toronto', 'Oakville', 'Ottawa', 'Brampton', 'Mississauga', 'Hamilton', 'Kitchener', 'Waterloo', 'Guelph', 'Windsor'];

const COMMUNITY_CITY = {
  byron: 'London',
  lambeth: 'London',
  sunningdale: 'London',
  'hunt club': 'London',
  'upper richmond village': 'London',
  kilworth: 'Middlesex Centre',
  komoka: 'Middlesex Centre',
  ilderton: 'Middlesex Centre',
  delaware: 'Middlesex Centre',
  'grand bend': 'Lambton Shores',
  'port franks': 'Lambton Shores',
  forest: 'Lambton Shores',
  bayfield: 'Bluewater',
  exeter: 'South Huron',
  'port stanley': 'Central Elgin',
  'ailsa craig': 'North Middlesex',
};

function fold(value) {
  return String(value || '').toLowerCase().replace(/[.'’]/g, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function stripPlaceSuffix(raw) {
  let value = String(raw || '').replace(/\s+/g, ' ').trim();
  let changed = true;
  while (changed && value) {
    changed = false;
    value = value.replace(/[,\s]+$/g, '').trim();
    const lower = value.toLowerCase();
    for (const suffix of SUFFIXES) {
      if (lower === suffix) return value;
      const ending = new RegExp('[,\\s]+' + suffix + '$', 'i');
      if (ending.test(value)) {
        value = value.replace(ending, '').replace(/[,\s]+$/g, '').trim();
        changed = true;
        break;
      }
    }
  }
  return value;
}

export function normalizeListingSearch(raw) {
  const original = String(raw || '').trim().replace(/\s+/g, ' ');
  return { original, query: stripPlaceSuffix(original) };
}

function placeKey(value) {
  return fold(stripPlaceSuffix(value));
}

function addPlace(map, name, place) {
  const key = fold(name);
  if (!key || map.has(key)) return;
  map.set(key, place);
}

function places() {
  const map = new Map();
  for (const city of SOUTHWEST_CITIES.concat(EXTRA_CITIES)) {
    addPlace(map, city, { kind: 'city', name: city, city });
  }
  for (const market of MAJOR_MARKETS) {
    for (const sub of market.submarkets || []) {
      const name = String(sub.name || '').trim();
      if (!name) continue;
      const key = fold(name);
      const parent = COMMUNITY_CITY[key];
      if (parent) addPlace(map, name, { kind: 'community', name, city: parent, community: name });
      else if (!map.has(key)) addPlace(map, name, { kind: 'city', name, city: name });
    }
  }
  for (const [key, city] of Object.entries(COMMUNITY_CITY)) {
    const name = key.replace(/\b\w/g, letter => letter.toUpperCase());
    addPlace(map, key, { kind: 'community', name, city, community: name });
  }
  addPlace(map, 'st thomas', { kind: 'city', name: 'St. Thomas', city: 'St. Thomas' });
  addPlace(map, 'st marys', { kind: 'city', name: 'St. Marys', city: 'St. Marys' });
  addPlace(map, 'mt brydges', { kind: 'community', name: 'Mt Brydges', city: 'Strathroy-Caradoc', community: 'Mt Brydges' });
  return map;
}

const PLACE_MAP = places();

export function knownPlace(raw) {
  const key = placeKey(raw);
  if (!key) return null;
  return PLACE_MAP.get(key) || null;
}

export function cityNameForms(city) {
  const folded = fold(city);
  if (folded === 'st marys') return ['St. Marys', 'St Marys'];
  if (folded === 'st thomas') return ['St. Thomas', 'St Thomas'];
  const cleaned = String(city || '').trim().replace(/\s+/g, ' ');
  return cleaned ? [cleaned] : [];
}

export function cityMatchClause(city, quote) {
  const parts = [];
  for (const form of cityNameForms(city)) {
    const safe = quote(form);
    parts.push("(City eq '" + safe + "' or startswith(City,'" + safe + " ') or CityRegion eq '" + safe + "')");
  }
  return parts.length === 1 ? parts[0] : '(' + parts.join(' or ') + ')';
}

export function placeClause(place, quote) {
  if (!place) return '';
  if (place.kind === 'community' && place.community) {
    const community = quote(place.community);
    const parent = place.city && fold(place.city) !== fold(place.community) ? quote(place.city) : '';
    if (parent) return "(City eq '" + parent + "' and CityRegion eq '" + community + "')";
    return "(CityRegion eq '" + community + "' or City eq '" + community + "')";
  }
  return cityMatchClause(place.city || place.name, quote);
}

export function southwestClause(quote) {
  const parts = [];
  const seen = new Set();
  for (const city of SOUTHWEST_CITIES) {
    const key = fold(city);
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(cityMatchClause(city, quote));
  }
  return '(' + parts.join(' or ') + ')';
}

export function wantsSouthwestDefault(input = {}) {
  const q = String(input.q || '').trim();
  const city = String(input.city || '').trim();
  const community = String(input.community || '').trim();
  if (q || community) return false;
  if (input.primeOnly === true || input.primeOnly === 'true') return false;
  if (city && city !== 'All') return false;
  return true;
}

export function rowInSouthwest(row) {
  const city = fold(row && row.City);
  const region = fold(row && row.CityRegion);
  if (!city && !region) return false;
  return SOUTHWEST_CITIES.some(name => {
    const key = fold(name);
    return city === key || city.startsWith(key + ' ') || region === key;
  });
}

export function rowMatchesPlace(row, place) {
  if (!place) return false;
  const city = fold(row && row.City);
  const region = fold(row && row.CityRegion);
  if (place.kind === 'community') {
    const community = fold(place.community || place.name);
    const parent = fold(place.city);
    const regionOk = region === community || city === community;
    const cityOk = !parent || city === parent || city.startsWith(parent + ' ') || region === community;
    return regionOk && cityOk;
  }
  const forms = cityNameForms(place.city || place.name).map(fold);
  return forms.some(form => city === form || city.startsWith(form + ' ') || region === form);
}

function mediaUrl(row) {
  if (typeof row === 'string') return row;
  return row && typeof row.MediaURL === 'string' ? row.MediaURL : '';
}

function imageMedia(row) {
  const url = mediaUrl(row);
  if (!url) return false;
  if (/\.(pdf|mp4|mov|m4v|webm)(\?|$)/i.test(url)) return false;
  if (!row || typeof row === 'string') return true;
  const kind = String(row.MediaCategory || row.MediaType || row.MediaClassification || '');
  if (kind && /document|video|pdf|tour|floor.?plan/i.test(kind) && !/photo|image|picture/i.test(kind)) return false;
  return true;
}

export function sortListingMedia(rows) {
  const list = Array.isArray(rows) ? rows.filter(imageMedia) : [];
  return list.slice().sort((left, right) => {
    const leftPreferred = left && typeof left === 'object' && left.PreferredPhotoYN === true ? 0 : 1;
    const rightPreferred = right && typeof right === 'object' && right.PreferredPhotoYN === true ? 0 : 1;
    if (leftPreferred !== rightPreferred) return leftPreferred - rightPreferred;
    const leftOrder = Number(left && typeof left === 'object' ? left.Order : NaN);
    const rightOrder = Number(right && typeof right === 'object' ? right.Order : NaN);
    const leftRank = Number.isFinite(leftOrder) ? leftOrder : 9999;
    const rightRank = Number.isFinite(rightOrder) ? rightOrder : 9999;
    return leftRank - rightRank;
  });
}
