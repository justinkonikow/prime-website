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
  '/huron-county/': 'huron-county',
  '/elgin-county/': 'elgin-county',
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

const SHORE = new Set(['Grand Bend', 'Bayfield', 'Goderich', 'Lambton Shores', 'Long Point', 'Port Stanley', 'Port Franks', 'Sarnia']);

const TYPE_OVERVIEWS = {
  Waterfront: {
    where: NOTES.Waterfront,
    firstQ: 'What should I know about buying on Lake Huron or Lake Erie?',
    firstA: ' Ask about access to the water, whether you would use the property year-round, and whether it is on municipal services or a well and septic. A PRIME specialist can go through that for a property you are considering.',
    lookQ: 'What is it like to look at waterfront property?',
    hearQ: 'How can I hear about new waterfront listings?',
    whoQ: 'Who can I talk to about waterfront property?',
    whoA: 'A PRIME specialist for waterfront property. Use the form on this page and a person replies.',
  },
  Recreational: {
    where: 'Recreational property covers seasonal cottages, bush lots, trail and hunting land, and rural acreage across Southwestern Ontario.',
    firstQ: 'What should I know about buying recreational property?',
    firstA: ' Ask about road access in every season, zoning, and what you can build. A PRIME specialist can go through that for a property you are considering.',
    lookQ: 'What is it like to look at recreational property?',
    hearQ: 'How can I hear about new recreational listings?',
    whoQ: 'Who can I talk to about recreational property?',
    whoA: 'A PRIME specialist for recreational property. Use the form on this page and a person replies.',
  },
  Farms: {
    where: 'Farms and land cover cash-crop acreage, livestock farms, and smaller rural properties across Southwestern Ontario.',
    firstQ: 'What should I know about buying a farm?',
    firstA: ' Ask about the land, the buildings, the access, and how you plan to use the property. A PRIME farm specialist can walk through that with you.',
    lookQ: 'What is it like to look at farms and land?',
    hearQ: 'How can I hear about new farm and land listings?',
    whoQ: 'Who can I talk to about farms and land?',
    whoA: 'A PRIME farm and land specialist. Use the form on this page and a person replies.',
  },
  Commercial: {
    where: 'Commercial property covers industrial, retail, office, multi-family, and development sites across Southwestern Ontario.',
    firstQ: 'What should I know about buying commercial property?',
    firstA: ' Ask about the use, the zoning, and the numbers behind the property. A PRIME commercial specialist can walk through that with you.',
    lookQ: 'What is it like to look at commercial property?',
    hearQ: 'How can I hear about new commercial listings?',
    whoQ: 'Who can I talk to about commercial property?',
    whoA: 'A PRIME commercial specialist. Use the form on this page and a person replies.',
  },
};

export const TYPE_OVERVIEW_NAMES = Object.keys(TYPE_OVERVIEWS);

function typeOverviewFaqs(name) {
  const spec = TYPE_OVERVIEWS[name];
  return [
    { q: spec.firstQ, a: spec.where + spec.firstA },
    { q: spec.lookQ, a: spec.where + ' A PRIME specialist can walk through the kinds of property there.' },
    { q: spec.hearQ, a: 'Ask PRIME to watch this search. A person at PRIME emails you when a matching listing is ready to share.' },
    { q: spec.whoQ, a: spec.whoA },
  ];
}

export function countKeyFor(pagePath) {
  const path = String(pagePath || '');
  const url = path.endsWith('/') ? path : path + '/';
  return COUNT_KEYS[url] || '';
}

function placeNote(place) {
  return NOTES[place] || (place + ' is in Southwestern Ontario. A PRIME specialist can walk through the streets, services and property types.');
}

export function areaIntro(name) {
  return placeNote(String(name || 'This area'));
}

export function areaFaqs(name) {
  if (TYPE_OVERVIEWS[name]) return typeOverviewFaqs(name);
  const place = String(name || 'this area');
  const where = placeNote(place);
  const first = SHORE.has(place)
    ? {
      q: 'What should I know about buying near the lake in ' + place + '?',
      a: where + ' Ask about access to the water, whether you would use the property year-round, and whether it is on municipal services or a well and septic. A PRIME specialist can go through that for a property you are considering.',
    }
    : {
      q: 'How long do homes take to sell in ' + place + '?',
      a: 'It depends on the property type, neighbourhood, price point, and season. Request a PRIME home valuation and a local specialist will walk you through recent comparable sales and realistic timing for your property.',
    };
  return [
    first,
    {
      q: 'What is it like to look at property in ' + place + '?',
      a: 'Looking in ' + place + ' means comparing streets, property types, and how each home fits daily life. Ask a PRIME specialist to walk through current listings, or request a home valuation if you are weighing a sale.',
    },
    {
      q: 'How can I hear about new listings in ' + place + '?',
      a: 'Ask PRIME to watch listings in ' + place + '. A person at PRIME emails you when a matching listing is ready to share.',
    },
    {
      q: 'Who can I talk to about ' + place + '?',
      a: 'A PRIME specialist for ' + place + '. Use the form on this page and a person replies.',
    },
  ];
}

export function farmFaqs(name) {
  const place = String(name || 'this area');
  return [
    {
      q: 'What should I look at before buying a farm in ' + place + '?',
      a: 'Farms differ from one property to the next. Ask about the land, the buildings, the access and how you plan to use the farm. A PRIME farm specialist can walk through that with you.',
    },
    {
      q: 'Who can I talk to about farmland in ' + place + '?',
      a: 'A PRIME farm and land specialist. The agricultural team includes people who farm, and a person replies from this page.',
    },
    {
      q: 'How do I ask about a farm that is not on this page?',
      a: 'Use the form and say what you are looking for. A person at PRIME looks with you and emails you.',
    },
    {
      q: 'What kinds of farms come up in ' + place + '?',
      a: 'Cash-crop land, livestock farms and smaller hobby farms all come up. A specialist can help you tell them apart for your plans.',
    },
  ];
}
