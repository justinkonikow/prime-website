// Public roster for the team page.
export const AGENTS = [
  { id: 'jk', slug: 'justin-konikow', name: 'Justin Konikow & Shannon Grogan', title: 'Co-founders, PRIME Real Estate', email: 'info@primebrokerage.ca', phone: '519-473-9992', photo: '/shared/assets/agents/jk.png', people: 2, bio: 'Justin Konikow and Shannon Grogan are co-founders of PRIME Real Estate Brokerage and PRIME Media Productions. They are Co-founders, PRIME Real Estate. Inquiries come through the brokerage at info@primebrokerage.ca and 519-473-9992.' },
  { id: 'ab', slug: 'alex-bejenaru', name: 'Alex Bejenaru', title: 'Realtor®', email: 'alex@primebrokerage.ca', photo: '/shared/assets/agents/ab.png', people: 1, bio: null },
  { id: 'kd', slug: 'kimberley-depencier', name: 'Kim Depencier', title: 'Realtor®', email: 'kim@primebrokerage.ca', photo: '/shared/assets/agents/kd.png', people: 1, bio: null },
  { id: 'ne', slug: 'nolan-edmonds', name: 'Nolan Edmonds', title: 'Realtor®', email: 'nolan@primebrokerage.ca', photo: '/shared/assets/agents/ne.png', people: 1, bio: null },
  { id: 'bf', slug: 'betty-fordyce', name: 'Betty Fordyce', title: 'Realtor®', email: 'betty@primebrokerage.ca', photo: '/shared/assets/agents/bf.png', people: 1, bio: null },
  { id: 'sg', slug: 'sam-gerofsky', name: 'Sam Gerofsky', title: 'Realtor®', email: 'sam@primebrokerage.ca', phone: '519 636 6297', photo: '/shared/assets/agents/sg.png', people: 1, bio: null },
  { id: 'lg', slug: 'lynette-gonyou', name: 'Lynette Gonyou', title: 'Realtor®', email: 'lynette@primebrokerage.ca', photo: '/shared/assets/agents/lg.png', people: 1, bio: null },
  { id: 'kh', slug: 'kyle-henry', name: 'Kyle Henry', title: 'Realtor®', email: 'kyle@primebrokerage.ca', photo: '/shared/assets/agents/kh.png', people: 1, bio: null },
  { id: 'rh', slug: 'roger-horvath', name: 'Roger Horvath', title: 'Realtor®', email: 'roger@primebrokerage.ca', photo: '/shared/assets/agents/rh.png', people: 1, bio: null },
  { id: 'rm', slug: 'ryan-mclean', name: 'Ryan McLean', title: 'Realtor®', email: 'ryan@primebrokerage.ca', photo: '/shared/assets/agents/rm.png', people: 1, bio: null },
  { id: 'kp', slug: 'kellan-paniccia', name: 'Kellan James Paniccia', title: 'Realtor®', email: 'kellan@primebrokerage.ca', photo: '/shared/assets/agents/kp.png', people: 1, bio: null },
  { id: 'ap', slug: 'alana-pawlaszyk', name: 'Alana Pawlaszyk', title: 'Realtor®', email: 'alana@primebrokerage.ca', photo: '/shared/assets/agents/ap.png', people: 1, bio: null },
  { id: 'rp', slug: 'rob-james-pelchat', name: 'Rob James Pelchat', title: 'Realtor®', email: 'robjames@primebrokerage.ca', photo: '/shared/assets/agents/rp.png', people: 1, bio: null },
  { id: 'sp', slug: 'sandra-chenier', name: 'Sandra Pocrnic', title: 'Realtor®', email: 'sandra@primebrokerage.ca', photo: '/shared/assets/agents/sp.png', people: 1, bio: null },
  { id: 'as', slug: 'adnan-selimovic', name: 'Adnan Selimovic', title: 'Realtor®', email: 'adnan@primebrokerage.ca', photo: '/shared/assets/agents/as.png', people: 1, bio: null },
  { id: 'ns', slug: 'nathan-smith', name: 'Nathan Smith', title: 'Realtor®', email: 'nathansmith@primebrokerage.ca', photo: '/shared/assets/agents/ns.png', people: 1, bio: null },
  { id: 'rs', slug: 'rob-sutherland', name: 'Rob Sutherland', title: 'Realtor®', email: 'rob@primebrokerage.ca', photo: '/shared/assets/agents/rs.png', people: 1, bio: null },
  { id: 'tt', slug: 'trevor-tyson', name: 'Trevor Tyson', title: 'Realtor®', email: 'trevor@primebrokerage.ca', photo: '/shared/assets/agents/tt.png', people: 1, bio: null },
  { id: 'jv', slug: 'julie-varley', name: 'Julie Varley', title: 'Realtor®', email: 'julie@primebrokerage.ca', phone: '519 670 2290', photo: '/shared/assets/agents/jv.png', people: 1, bio: null },
];

// Display order for the short team strip. Justin and Shannon stay first.
// This is not alphabetical and it does not assign a page to a specialist.
export const TEAM_STRIP = [
  'justin-konikow',
  'sam-gerofsky',
  'julie-varley',
  'ryan-mclean',
  'alex-bejenaru',
  'kimberley-depencier',
];

export function teamStripAgents(slugs = TEAM_STRIP) {
  const bySlug = new Map(AGENTS.map(agent => [agent.slug, agent]));
  return slugs.map(slug => bySlug.get(slug)).filter(Boolean);
}

export function rosterPeopleCount() {
  return AGENTS.reduce((sum, agent) => sum + agent.people, 0);
}

export function agentBySlug(slug) {
  return AGENTS.find(agent => agent.slug === slug) || null;
}

export function agentByEmail(email) {
  const value = String(email || '').trim().toLowerCase();
  return AGENTS.find(agent => agent.email.toLowerCase() === value) || null;
}
