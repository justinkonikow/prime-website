const COUNT_KEYS = {
  '/london/byron/': 'byron',
  '/grand-bend/': 'grand-bend',
  '/grand-bend/residential/': 'grand-bend',
  '/grand-bend/waterfront/': 'grand-bend',
  '/bayfield/': 'bayfield',
  '/bayfield/residential/': 'bayfield',
  '/bayfield/waterfront/': 'bayfield',
  '/goderich/': 'goderich',
  '/goderich/waterfront/': 'goderich',
  '/exeter/': 'exeter',
  '/london/commercial/': 'london-commercial',
  '/waterfront/': 'lake-huron',
};

const NOTES = {
  Byron: 'Byron is in southwest London, along the Thames River near Springbank Park and Boler Mountain.',
  'Grand Bend': 'Grand Bend is on Lake Huron in Lambton Shores. Homes, waterfront and land are different searches.',
  Bayfield: 'Bayfield is a village in Bluewater, Huron County, at the Bayfield River on Lake Huron.',
  Exeter: 'Exeter is in South Huron, Huron County, inland from Lake Huron.',
  Goderich: 'Goderich is on Lake Huron in Huron County, where the Maitland River meets the lake.',
  London: 'London is in Middlesex County. Neighbourhoods, commercial property and land are separate searches.',
  'Lambton Shores': 'Lambton Shores includes Grand Bend, Port Franks, Ipperwash, Forest, Thedford and Arkona.',
  'Long Point': 'Long Point is on Lake Erie near Port Rowan in Norfolk County.',
  'Huron County': 'Huron County is on Ontario\'s west coast and includes Bayfield, Goderich, Exeter, Clinton and Seaforth.',
  Waterfront: 'This waterfront search runs from Grand Bend and Bayfield on Lake Huron to Long Point on Lake Erie.',
  'South Huron': 'South Huron is in Huron County and includes Exeter, between London and the Lake Huron shore.',
  'St. Thomas': 'St. Thomas is in Elgin County, south of London.',
  'Port Stanley': 'Port Stanley is on Lake Erie in Elgin County.',
  Sarnia: 'Sarnia is on Lake Huron in Lambton County.',
  'Port Franks': 'Port Franks is on Lake Huron in Lambton Shores, north of Grand Bend.',
};

export function countKeyFor(pagePath) {
  const path = String(pagePath || '');
  const url = path.endsWith('/') ? path : path + '/';
  return COUNT_KEYS[url] || '';
}

export function areaFaqs(name) {
  const place = String(name || 'this area');
  const where = NOTES[place] || (place + ' is in Southwestern Ontario. A PRIME specialist can walk through the streets, services and property types.');
  return [
    { q: 'Where is ' + place + '?', a: where },
    { q: 'What does this page show?', a: 'Current listings in ' + place + ' when the search returns them, plus a way to ask a specialist. Sold prices stay behind a free account.' },
    { q: 'How do I hear about new listings?', a: 'Tick the checkbox on the form. A person emails you. There is no automated listing email.' },
    { q: 'Who answers?', a: 'A PRIME specialist for ' + place + '.' },
  ];
}
