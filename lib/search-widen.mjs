const PLACES = ['London', 'Grand Bend', 'Bayfield', 'Exeter', 'Ilderton', 'Lucan', 'Ailsa Craig', 'Sarnia', 'St. Marys', 'St. Thomas', 'Chatham-Kent', 'Woodstock', 'Tillsonburg', 'Norfolk County', 'Oxford County', 'Perth County', 'Goderich', 'Byron'];
const STREET = /\d|\b(street|st|avenue|ave|road|rd|drive|dr|boulevard|blvd|lane|ln|court|ct|way|crescent|cres|place|pl)\b/i;

export function formatTypedPrice(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 12);
  if (!digits) return '';
  return Number(digits).toLocaleString('en-CA');
}

export function postalShape(value) {
  const compact = String(value || '').toUpperCase().replace(/\s+/g, '');
  if (/^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(compact)) return { kind: 'postal', compact, fsa: compact.slice(0, 3) };
  if (/^[A-Z]\d[A-Z]$/.test(compact)) return { kind: 'fsa', compact, fsa: compact };
  return null;
}

function digits(value) {
  const cleaned = String(value || '').replace(/[$,\s]/g, '');
  return /^\d{1,12}$/.test(cleaned) ? cleaned : '';
}

function normalize(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function knownPlace(value) {
  const key = normalize(value);
  return PLACES.find(place => normalize(place) === key) || '';
}

function distance(left, right) {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let previous = i;
    for (let j = 1; j <= right.length; j += 1) {
      const next = left[i - 1] === right[j - 1] ? row[j - 1] : Math.min(row[j - 1], row[j], previous) + 1;
      row[j - 1] = previous;
      previous = next;
    }
    row[right.length] = previous;
  }
  return row[right.length];
}

export function suggestPlace(term) {
  if (!term || STREET.test(term) || postalShape(term)) return '';
  const key = normalize(term);
  if (key.length < 4) return '';
  let best = '';
  let score = 3;
  for (const place of PLACES) {
    const next = distance(key, normalize(place));
    if (next < score) {
      best = place;
      score = next;
    }
  }
  return score <= 2 ? best : '';
}

function base(input) {
  return {
    q: String(input.q || '').trim(),
    city: String(input.city || 'All').trim() || 'All',
    minPrice: digits(input.minPrice),
    maxPrice: digits(input.maxPrice),
    beds: digits(input.beds),
    baths: digits(input.baths),
    asset: 'residential',
    transaction: 'sale',
  };
}

function href(query) {
  const params = new URLSearchParams();
  for (const key of ['q', 'city', 'minPrice', 'maxPrice', 'beds', 'baths', 'w', 'was']) {
    const value = query[key];
    if (!value) continue;
    if (key === 'city' && value === 'All') continue;
    params.set(key, value);
  }
  params.set('asset', 'residential');
  params.set('transaction', 'sale');
  return '/listings/?' + params.toString();
}

function pack(next, code, was, note, extra = {}) {
  const query = { ...next, w: code };
  if (was) query.was = was;
  return {
    href: extra.contact ? '/contact/' : href(query),
    note,
    code,
    addressMiss: Boolean(extra.addressMiss),
    suggestion: extra.suggestion || '',
    contact: Boolean(extra.contact),
  };
}

export function widenSearch(input = {}) {
  const next = base(input);
  const citySet = next.city && next.city !== 'All';
  if (next.baths) {
    const was = next.baths;
    next.baths = '';
    return pack(next, 'baths', was, 'Removed the ' + was + '+ baths filter.');
  }
  if (next.beds) {
    const was = next.beds;
    next.beds = '';
    return pack(next, 'beds', was, 'Removed the ' + was + '+ beds filter.');
  }
  if (next.maxPrice || next.minPrice) {
    next.maxPrice = '';
    next.minPrice = '';
    return pack(next, 'price', '', 'Removed the price filter.');
  }
  const postal = postalShape(next.q);
  if (postal?.kind === 'postal') {
    next.q = postal.fsa;
    const where = citySet ? ' of ' + next.city : '';
    return pack(next, 'fsa', '', 'Showing homes within the ' + postal.fsa + ' area' + where + '.');
  }
  if (postal?.kind === 'fsa' && citySet) {
    next.q = '';
    return pack(next, 'city', '', 'Showing homes in ' + next.city + '.');
  }
  if (postal?.kind === 'fsa') {
    next.q = '';
    return pack(next, 'region', '', 'Showing homes across Southwestern Ontario.');
  }
  if (next.q && !knownPlace(next.q)) {
    const suggestion = suggestPlace(next.q);
    if (suggestion) {
      next.q = '';
      next.city = suggestion;
      return pack(next, 'suggest', '', 'No exact address match. Did you mean ' + suggestion + '?', { addressMiss: true, suggestion });
    }
    if (citySet) {
      const city = next.city;
      next.q = '';
      return pack(next, 'address', '', 'No exact address match. Showing homes in ' + city + '.', { addressMiss: true });
    }
    next.q = '';
    return pack(next, 'address', '', 'No exact address match. Showing homes across Southwestern Ontario.', { addressMiss: true });
  }
  if (next.q && citySet) {
    const city = next.city;
    next.q = '';
    return pack(next, 'city', '', 'Showing homes in ' + city + '.');
  }
  if (next.q) {
    next.q = '';
    return pack(next, 'region', '', 'Showing homes across Southwestern Ontario.');
  }
  if (citySet) {
    next.city = 'All';
    return pack(next, 'region', '', 'Showing homes across Southwestern Ontario.');
  }
  return pack(next, 'contact', '', 'Ask the PRIME team to search with you.', { contact: true });
}

export function widenNote(code, query = {}) {
  const was = String(query.was || '');
  const q = String(query.q || '').trim();
  const city = String(query.city || '').trim();
  const citySet = city && city !== 'All' && /^[A-Za-z][A-Za-z .'-]{0,60}$/.test(city);
  if (code === 'baths' && /^\d{1,2}$/.test(was)) return 'Removed the ' + was + '+ baths filter.';
  if (code === 'beds' && /^\d{1,2}$/.test(was)) return 'Removed the ' + was + '+ beds filter.';
  if (code === 'price') return 'Removed the price filter.';
  if (code === 'fsa' && /^[A-Za-z]\d[A-Za-z]$/.test(q)) {
    return 'Showing homes within the ' + q.toUpperCase() + ' area' + (citySet ? ' of ' + city : '') + '.';
  }
  if (code === 'city' && citySet) return 'Showing homes in ' + city + '.';
  if (code === 'suggest' && citySet) return 'No exact address match. Did you mean ' + city + '?';
  if (code === 'address' && citySet) return 'No exact address match. Showing homes in ' + city + '.';
  if (code === 'address') return 'No exact address match. Showing homes across Southwestern Ontario.';
  if (code === 'region') return 'Showing homes across Southwestern Ontario.';
  if (code === 'contact') return 'Ask the PRIME team to search with you.';
  return '';
}
