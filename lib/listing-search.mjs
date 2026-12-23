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
    parts.push("(City eq '" + safe + "' or startswith(City,'" + safe + " '))");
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

export function wantsSouthwestDefault(input = {}) {
  const q = String(input.q || '').trim();
  const city = String(input.city || '').trim();
  const community = String(input.community || '').trim();
  if (q || community) return false;
  if (input.primeOnly === true || input.primeOnly === 'true') return false;
  if (city && city !== 'All') return false;
  return true;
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

const DOCUMENT_KEYWORDS = [
  'schedule b', 'schedule a', 'schedule c', 'deposit', 'clause', 'agreement', 'offer',
  'disclosure', 'spis', 'floor plan', 'floorplan', 'survey', 'site plan', 'brochure',
  'feature sheet', 'terms', 'conditions', 'document', 'pdf',
];

const PHOTO_CATEGORY = /^(photo|photograph|image|picture)$/i;
const NON_IMAGE_EXT = /\.(pdf|docx?|xlsx?|pptx?|txt|rtf|mp4|mov|m4v|webm)(\?|$)/i;

function mediaUrl(row) {
  if (typeof row === 'string') return row;
  return row && typeof row.MediaURL === 'string' ? row.MediaURL : '';
}

function mediaText(row) {
  if (!row || typeof row === 'string') return mediaUrl(row);
  return [
    mediaUrl(row),
    row.ShortDescription,
    row.LongDescription,
    row.MediaCategory,
    row.MediaType,
    row.MimeType,
    row.MediaClassification,
  ].filter(value => typeof value === 'string' && value.trim()).join(' ').toLowerCase();
}

function photoCategory(value) {
  const text = String(value || '').trim();
  if (!text) return true;
  return PHOTO_CATEGORY.test(text) || /photo|image|picture/i.test(text) && !/document|floor|video|tour|supplement|logo/i.test(text);
}

function imageMime(value) {
  const text = String(value || '').trim().toLowerCase();
  if (!text) return true;
  if (text.includes('pdf') || text.includes('video') || text.includes('audio') || text.startsWith('application/') || text.startsWith('text/')) return false;
  return true;
}

export function isListingPhoto(row) {
  const url = mediaUrl(row);
  if (!url) return false;
  if (NON_IMAGE_EXT.test(url)) return false;
  if (!row || typeof row === 'string') return true;
  if (!photoCategory(row.MediaCategory)) return false;
  if (!imageMime(row.MediaType) || !imageMime(row.MimeType)) return false;
  const hay = mediaText(row);
  return !DOCUMENT_KEYWORDS.some(keyword => hay.includes(keyword));
}

function dimension(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

export function isTallPortraitPhoto(row) {
  if (!row || typeof row === 'string') return false;
  const width = dimension(row.ImageWidth ?? row.MediaWidth ?? row.Width);
  const height = dimension(row.ImageHeight ?? row.MediaHeight ?? row.Height);
  if (width == null || height == null) return false;
  return height > width * 1.15;
}

function sizeRank(row) {
  const label = String(row && typeof row === 'object' ? row.ImageSizeDescription || '' : '').toLowerCase();
  if (label === 'largest') return 5;
  if (label === 'large' || label === 'x-large') return 4;
  if (label === 'medium') return 3;
  if (label === 'small') return 2;
  if (label === 'thumbnail') return 1;
  const width = dimension(row && typeof row === 'object' ? row.ImageWidth : null) || 0;
  const height = dimension(row && typeof row === 'object' ? row.ImageHeight : null) || 0;
  return width * height > 0 ? 3 : 0;
}

function orderRank(row) {
  const order = Number(row && typeof row === 'object' ? row.Order : NaN);
  return Number.isFinite(order) ? order : 9999;
}

function comparePhotos(left, right) {
  const leftPortrait = isTallPortraitPhoto(left) ? 1 : 0;
  const rightPortrait = isTallPortraitPhoto(right) ? 1 : 0;
  if (leftPortrait !== rightPortrait) return leftPortrait - rightPortrait;
  const leftPreferred = left && typeof left === 'object' && left.PreferredPhotoYN === true ? 0 : 1;
  const rightPreferred = right && typeof right === 'object' && right.PreferredPhotoYN === true ? 0 : 1;
  if (leftPreferred !== rightPreferred) return leftPreferred - rightPreferred;
  const order = orderRank(left) - orderRank(right);
  if (order) return order;
  return sizeRank(right) - sizeRank(left);
}

function dedupePhotoSizes(rows) {
  const chosen = new Map();
  const extras = [];
  for (const row of rows) {
    if (!row || typeof row === 'string' || !Number.isFinite(Number(row.Order))) {
      extras.push(row);
      continue;
    }
    const key = String(row.Order);
    const current = chosen.get(key);
    if (!current || sizeRank(row) > sizeRank(current)) chosen.set(key, row);
  }
  return [...chosen.values(), ...extras];
}

export function sortListingMedia(rows) {
  const list = Array.isArray(rows) ? rows.filter(isListingPhoto) : [];
  return dedupePhotoSizes(list).sort(comparePhotos);
}

export function coverPhoto(rows) {
  return sortListingMedia(rows)[0] || null;
}
