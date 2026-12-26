const SUBTYPES = {
  detached: ['Detached'],
  'semi-detached': ['Semi-Detached', 'Semi Detached'],
  townhouse: ['Townhouse', 'Att/Row/Townhouse', 'Condo Townhouse'],
  condo: ['Condo Apartment', 'Condo', 'Apartment'],
  'vacant-land': ['Vacant Land', 'Land'],
  'farm-rural': ['Farm', 'Agricultural'],
  commercial: ['Commercial'],
};

export const SEARCH_FILTER_KEYS = ['subtype', 'dom', 'minSqft', 'parking', 'basement', 'openHouses'];

function fold(value) {
  return String(value || '').trim().toLowerCase();
}

function numberOrNull(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value.trim())) return Number(value);
  return null;
}

export function livingArea(card = {}) {
  const total = numberOrNull(card.buildingAreaTotal ?? card.sqft);
  if (total != null) return total;
  const range = String(card.livingAreaRange || '');
  const match = range.match(/(\d[\d,]*)/);
  return match ? Number(match[1].replace(/,/g, '')) : null;
}

export function parkingCount(card = {}) {
  const values = [card.parkingTotal, card.garageSpaces, card.parking].map(numberOrNull).filter(value => value != null);
  return values.length ? Math.max(...values) : null;
}

export function subtypeMatches(card, subtype) {
  const wanted = SUBTYPES[subtype];
  if (!wanted) return true;
  const sub = String(card.propertySubType || '');
  const type = String(card.propertyType || '');
  if (subtype === 'commercial') return type === 'Commercial' || type.startsWith('Commercial') || /commercial/i.test(sub);
  if (subtype === 'farm-rural') return /farm|agricultural|rural/i.test(type + ' ' + sub);
  if (subtype === 'vacant-land') return /vacant land|^land$/i.test(sub) || /vacant land|^land$/i.test(type);
  return wanted.some(value => fold(sub) === fold(value) || fold(sub).includes(fold(value)));
}

export function basementMatches(card, basement) {
  if (!basement || basement === 'any') return true;
  const text = fold(card.basement);
  if (!text) return false;
  if (basement === 'finished') return text.includes('finish');
  if (basement === 'walkout') return text.includes('walk');
  if (basement === 'separate') return text.includes('separate');
  return true;
}

export function cardMatchesExtraFilters(card, input = {}) {
  const subtype = fold(input.subtype);
  if (subtype && subtype !== 'any' && !subtypeMatches(card, subtype)) return false;
  const dom = String(input.dom || '');
  if (dom && dom !== 'any') {
    const days = numberOrNull(card.daysOnMarket);
    if (days == null) return false;
    if (dom === '30') {
      if (days < 30) return false;
    } else if (!/^\d{1,3}$/.test(dom) || days > Number(dom)) return false;
  }
  const minSqft = String(input.minSqft || '').replace(/[,\s]/g, '');
  if (minSqft) {
    if (!/^\d{1,6}$/.test(minSqft)) return false;
    const area = livingArea(card);
    if (area == null || area < Number(minSqft)) return false;
  }
  const parking = String(input.parking || '');
  if (parking && parking !== 'any') {
    const count = parkingCount(card);
    if (count == null || count < Number(parking)) return false;
  }
  if (!basementMatches(card, fold(input.basement))) return false;
  if (input.openHouses === true || input.openHouses === '1' || input.openHouses === 'true') {
    if (!card.openHouse) return false;
  }
  if (input.waterfront === true || input.waterfront === '1' || String(input.asset || '') === 'recreational') {
    if (card.waterfront !== 'Yes' && card.waterfront !== true) return false;
  }
  const minPrice = String(input.minPrice || '').replace(/[$,\s]/g, '');
  const maxPrice = String(input.maxPrice || '').replace(/[$,\s]/g, '');
  if (minPrice && /^\d+$/.test(minPrice) && (card.listPrice == null || card.listPrice < Number(minPrice))) return false;
  if (maxPrice && /^\d+$/.test(maxPrice) && (card.listPrice == null || card.listPrice > Number(maxPrice))) return false;
  const beds = String(input.beds || '');
  const baths = String(input.baths || '');
  if (beds && /^\d+$/.test(beds) && (card.beds == null || card.beds < Number(beds))) return false;
  if (baths && /^\d+$/.test(baths) && (card.baths == null || card.baths < Number(baths))) return false;
  return true;
}

export function extraFilterClauses(input = {}) {
  const clauses = [];
  const subtype = fold(input.subtype);
  if (subtype === 'detached') clauses.push("PropertySubType eq 'Detached'");
  else if (subtype === 'semi-detached') clauses.push("(PropertySubType eq 'Semi-Detached' or PropertySubType eq 'Semi Detached')");
  else if (subtype === 'townhouse') clauses.push("(PropertySubType eq 'Townhouse' or PropertySubType eq 'Att/Row/Townhouse')");
  else if (subtype === 'condo') clauses.push("(PropertySubType eq 'Condo Apartment' or PropertySubType eq 'Condo')");
  else if (subtype === 'vacant-land') clauses.push("(PropertySubType eq 'Vacant Land' or PropertyType eq 'Vacant Land')");
  else if (subtype === 'farm-rural') clauses.push("(PropertyType eq 'Farm' or PropertySubType eq 'Farm' or PropertySubType eq 'Agricultural')");
  else if (subtype === 'commercial') clauses.push("(PropertyType eq 'Commercial' or startswith(PropertyType,'Commercial'))");
  const dom = String(input.dom || '');
  if (dom === '30') clauses.push('DaysOnMarket ge 30');
  else if (/^(1|3|7|14)$/.test(dom)) clauses.push('DaysOnMarket le ' + dom);
  const minSqft = String(input.minSqft || '').replace(/[,\s]/g, '');
  if (/^\d{1,6}$/.test(minSqft)) clauses.push('BuildingAreaTotal ge ' + minSqft);
  const parking = String(input.parking || '');
  if (/^[123]$/.test(parking)) clauses.push('(ParkingTotal ge ' + parking + ' or GarageSpaces ge ' + parking + ')');
  const basement = fold(input.basement);
  if (basement === 'finished') clauses.push("contains(Basement,'Finished')");
  else if (basement === 'walkout') clauses.push("contains(Basement,'Walk')");
  else if (basement === 'separate') clauses.push("contains(Basement,'Separate')");
  if (String(input.asset || '') === 'recreational') clauses.push('WaterfrontYN eq true');
  return clauses;
}

export function soldSearchHref(input = {}) {
  const params = new URLSearchParams();
  const city = typeof input.city === 'string' ? input.city.trim() : '';
  const q = typeof input.q === 'string' ? input.q.trim() : '';
  if (city && city !== 'All' && city !== 'All Ontario') params.set('city', city);
  if (q) params.set('q', q);
  const query = params.toString();
  return '/sold/' + (query ? '?' + query : '');
}
