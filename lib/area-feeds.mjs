// The same residential feed inputs the area pages use. Listings search
// for one of these town names must run these inputs, not a different city match.
export const RESIDENTIAL_AREA_SEARCHES = {
  byron: [{ q: 'Byron' }],
  'grand-bend': [{ city: 'Lambton Shores', community: 'Grand Bend' }],
  bayfield: [{ city: 'Bluewater', community: 'Bayfield' }],
  goderich: [{ city: 'Goderich' }, { city: 'Central Huron' }, { city: 'Ashfield' }],
  exeter: [{ city: 'South Huron', community: 'Exeter' }],
  'lake-huron': [{ city: 'Lambton Shores' }, { city: 'South Huron' }, { city: 'Bluewater' }],
  'huron-county': [
    { city: 'Goderich' },
    { city: 'Central Huron' },
    { city: 'Ashfield' },
    { city: 'Bluewater' },
    { city: 'South Huron' },
    { city: 'Huron East' },
    { city: 'North Huron' },
    { city: 'Morris-Turnberry' },
    { city: 'Howick' },
    { city: 'ACW' },
  ],
  'elgin-county': [
    { city: 'St. Thomas' },
    { city: 'Central Elgin' },
    { city: 'Aylmer' },
    { city: 'Bayham' },
    { city: 'Malahide' },
    { city: 'Dutton/Dunwich' },
    { city: 'West Elgin' },
    { city: 'Southwold' },
  ],
};

const NAMES = {
  byron: 'byron',
  'grand bend': 'grand-bend',
  bayfield: 'bayfield',
  goderich: 'goderich',
  exeter: 'exeter',
  'lake huron': 'lake-huron',
  'huron county': 'huron-county',
  'elgin county': 'elgin-county',
};

export function residentialSearchesFor(name) {
  const key = String(name || '').trim().toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ');
  const id = NAMES[key];
  const searches = id ? RESIDENTIAL_AREA_SEARCHES[id] : null;
  return searches ? searches.map(item => ({ ...item })) : null;
}
