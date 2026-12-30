import { COUNTY_SCOPES } from './geography.mjs';

export const SWO_REGIONS = [
  {
    id: 'london-middlesex',
    name: 'London + Middlesex',
    anchor: 'Home base',
    towns: ['London (North · South · East · West)', 'Ilderton', 'Lucan', 'Komoka', 'Strathroy', 'Mt Brydges', 'Ailsa Craig', 'Parkhill', 'Dorchester', 'Thorndale'],
    community: '',
  },
  {
    id: 'lambton-lake',
    name: 'Lambton Shores + the Lake',
    anchor: 'Grand Bend to Sarnia',
    towns: ['Grand Bend', 'Forest', 'Thedford', 'Arkona', 'Sarnia', 'Plympton-Wyoming', 'Point Edward', 'Bright’s Grove'],
    community: 'grand-bend',
  },
  {
    id: 'huron-bruce',
    name: 'Huron + Bruce Coast',
    anchor: 'Bayfield to Kincardine',
    towns: ['Bayfield', 'Goderich', 'Kincardine', 'Exeter', 'Hensall', 'Zurich', 'Clinton', 'Seaforth', 'Brussels', 'Auburn'],
    community: 'exeter',
  },
  {
    id: 'elgin',
    name: 'Elgin County',
    anchor: 'St. Thomas to the lakeshore',
    towns: ['St. Thomas', 'Port Stanley', 'Aylmer', 'Belmont', 'Sparta', 'Dutton', 'Rodney', 'West Lorne'],
    community: 'st-thomas',
  },
  {
    id: 'chatham-kent',
    name: 'Chatham-Kent',
    anchor: 'Western reach',
    towns: ['Chatham', 'Wallaceburg', 'Tilbury', 'Blenheim', 'Ridgetown'],
    community: 'chatham',
  },
  ...Object.entries(COUNTY_SCOPES).map(([name]) => ({
    id: name.toLowerCase().replaceAll(' ', '-'),
    name,
    anchor: 'Explore the county',
    towns: COUNTY_SCOPES[name],
    community: name.toLowerCase().replaceAll(' ', '-'),
  })),
];
