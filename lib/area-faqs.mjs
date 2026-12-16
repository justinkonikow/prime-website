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

const SHORE = new Set(['Grand Bend', 'Bayfield', 'Goderich', 'Waterfront', 'Lambton Shores', 'Long Point', 'Port Stanley', 'Port Franks', 'Sarnia']);

export function countKeyFor(pagePath) {
  const path = String(pagePath || '');
  const url = path.endsWith('/') ? path : path + '/';
  return COUNT_KEYS[url] || '';
}

function placeNote(place) {
  return NOTES[place] || (place + ' is in Southwestern Ontario. A PRIME specialist can walk through the streets, services and property types.');
}

export function areaFaqs(name) {
  const place = String(name || 'this area');
  const where = placeNote(place);
  const first = place === 'Waterfront'
    ? {
      q: 'What should I know about buying on Lake Huron or Lake Erie?',
      a: where + ' Ask about access to the water, whether you would use the property year-round, and whether it is on municipal services or a well and septic. A PRIME specialist can go through that for a property you are considering.',
    }
    : SHORE.has(place)
    ? {
      q: 'What should I know about buying near the lake in ' + place + '?',
      a: where + ' Ask about access to the water, whether you would use the property year-round, and whether it is on municipal services or a well and septic. A PRIME specialist can go through that for a property you are considering.',
    }
    : {
      q: 'How long do homes take to sell in ' + place + '?',
      a: 'It depends on the property, the street and the season. A PRIME specialist who knows ' + place + ' can talk through timing for a home you have in mind.',
    };
  return [
    first,
    {
      q: 'What is it like to look at property in ' + place + '?',
      a: where + ' A PRIME specialist can walk through the streets and the kinds of property there.',
    },
    {
      q: 'How can I hear about new listings in ' + place + '?',
      a: 'Tick the box on the form and a person at PRIME emails you about new listings here.',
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
