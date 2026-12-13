// PRIME Real Estate Brokerage roster — current public source: primebrokerage.ca/find-an-agent/.
// November 4: one public-directory profile was left off this candidate after it was removed from the source page.
// Original roster files stay in the archive. This file does not record a licensing or employment decision.
// Only fields shown on the public site are populated:
//   name, title, email, phone (phone only shown for two agents publicly).
//   On the live site Justin is REALTOR® and Shannon is BROKER OF RECORD —
//   represented here as a joint card with combined title.
// `slug` matches the profile page URL on primebrokerage.ca.
// `photo` is a local file under shared/assets/agents/{id}.png, cropped from
// the live primebrokerage.ca/our-agents/ page (original capture; roster links rechecked October 9, 2026).
// `bio` is filled in when sourced from a profile page; null otherwise.
const ALL_AGENTS = [
  { id: 'jk',  slug: 'justin-konikow',     name: 'Justin Konikow & Shannon Grogan', title: 'Justin Konikow · Real estate agent / Shannon Grogan · Broker of Record', email: 'info@primebrokerage.ca',         photo: '/shared/assets/agents/jk.png', bio: "Justin Konikow is a co-founder of PRIME Real Estate Brokerage and PRIME Media Productions. Contact Justin and Shannon to discuss your property goals and the services available through PRIME." },
  { id: 'ab',  slug: 'alex-bejenaru',      name: 'Alex Bejenaru',          title: 'Realtor®', email: 'alex@primebrokerage.ca',         photo: '/shared/assets/agents/ab.png',  bio: null },
  { id: 'kd',  slug: 'kimberley-depencier', name: 'Kim Depencier',         title: 'Realtor®', email: 'kim@primebrokerage.ca',          photo: '/shared/assets/agents/kd.png',  bio: null },
  { id: 'ne',  slug: 'nolan-edmonds',      name: 'Nolan Edmonds',          title: 'Realtor®', email: 'nolan@primebrokerage.ca',        photo: '/shared/assets/agents/ne.png',  bio: null },
  { id: 'bf',  slug: 'betty-fordyce',      name: 'Betty Fordyce',          title: 'Realtor®', email: 'betty@primebrokerage.ca',        photo: '/shared/assets/agents/bf.png',  bio: null },
  { id: 'sg',  slug: 'sam-gerofsky',       name: 'Sam Gerofsky',           title: 'Realtor®', email: 'sam@primebrokerage.ca',          phone: '519 636 6297', photo: '/shared/assets/agents/sg.png', bio: null },
  { id: 'lg',  slug: 'lynette-gonyou',     name: 'Lynette Gonyou',         title: 'Realtor®', email: 'lynette@primebrokerage.ca',      photo: '/shared/assets/agents/lg.png',  bio: null },
  { id: 'kh',  slug: 'kyle-henry',         name: 'Kyle Henry',             title: 'Realtor®', email: 'kyle@primebrokerage.ca',         photo: '/shared/assets/agents/kh.png',  bio: null },
  { id: 'rh',  slug: 'roger-horvath',      name: 'Roger Horvath',          title: 'Realtor®', email: 'roger@primebrokerage.ca',        photo: '/shared/assets/agents/rh.png',  bio: null },
  { id: 'rm',  slug: 'ryan-mclean',        name: 'Ryan McLean',            title: 'Realtor®', email: 'ryan@primebrokerage.ca',         photo: '/shared/assets/agents/rm.png',  bio: null },
  { id: 'kp',  slug: 'kellan-paniccia',    name: 'Kellan James Paniccia',  title: 'Realtor®', email: 'kellan@primebrokerage.ca',       photo: '/shared/assets/agents/kp.png',  bio: null },
  { id: 'ap',  slug: 'alana-pawlaszyk',    name: 'Alana Pawlaszyk',        title: 'Realtor®', email: 'alana@primebrokerage.ca',        photo: '/shared/assets/agents/ap.png',  bio: null },
  { id: 'rp',  slug: 'rob-james-pelchat',  name: 'Rob James Pelchat',      title: 'Realtor®', email: 'robjames@primebrokerage.ca',     photo: '/shared/assets/agents/rp.png',  bio: null },
  { id: 'sp',  slug: 'sandra-chenier',     name: 'Sandra Pocrnic',         title: 'Realtor®', email: 'sandra@primebrokerage.ca',       photo: '/shared/assets/agents/sp.png',  bio: null },
  { id: 'as',  slug: 'adnan-selimovic',    name: 'Adnan Selimovic',        title: 'Realtor®', email: 'adnan@primebrokerage.ca',        photo: '/shared/assets/agents/as.png',  bio: null },
  { id: 'ns',  slug: 'nathan-smith',       name: 'Nathan Smith',           title: 'Realtor®', email: 'nathansmith@primebrokerage.ca',  photo: '/shared/assets/agents/ns.png',  bio: null },
  { id: 'rs',  slug: 'rob-sutherland',     name: 'Rob Sutherland',         title: 'Realtor®', email: 'rob@primebrokerage.ca',          photo: '/shared/assets/agents/rs.png',  bio: null },
  { id: 'tt',  slug: 'trevor-tyson',       name: 'Trevor Tyson',           title: 'Realtor®', email: 'trevor@primebrokerage.ca',       photo: '/shared/assets/agents/tt.png',  bio: null },
  { id: 'jv',  slug: 'julie-varley',       name: 'Julie Varley',           title: 'Realtor®', email: 'julie@primebrokerage.ca',        phone: '519 670 2290', photo: '/shared/assets/agents/jv.png', bio: null },
];

// Helper: agent photo URL — looks up the hidden preload <img id="photo-{id}">
// in the host document and returns its resolved .src (a blob: URL after the
// bundler unpacks it at runtime). JS string literals aren't rewritten by the
// bundler, but DOM attribute values are, so this is how we reach the photos.
function agentPhoto(id) {
  if (typeof document === 'undefined') return null;
  const el = document.getElementById('photo-' + id);
  return el ? el.src : null;
}

// Helper: agent monogram (initials), used as fallback if a photo is missing.
function agentInitials(name) {
  // Handle "Justin Konikow & Shannon Grogan" -> "JK"
  const first = name.split('&')[0].trim();
  const parts = first.split(/\s+/);
  const a = parts[0]?.[0] || '';
  const b = parts[parts.length - 1]?.[0] || '';
  return (a + b).toUpperCase();
}
// Helper: deterministic monogram bg from id, alternating PRIME palette
const MONOGRAM_BGS = ['#1B2562', '#10173F', '#1780C8', '#39B2F8', '#1B2562', '#10173F'];
function agentBg(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return MONOGRAM_BGS[h % MONOGRAM_BGS.length];
}

// Compact CAD price formatter, $1.245M / $745K
function fmtPrice(n) {
  if (n == null) return '-';
  if (n >= 1000000) return '$' + (n / 1000000).toFixed(n >= 10000000 ? 1 : 3).replace(/\.?0+$/, '') + 'M';
  if (n >= 1000)    return '$' + Math.round(n / 1000) + 'K';
  return '$' + n.toLocaleString();
}

window.ALL_AGENTS = ALL_AGENTS;
window.agentInitials = agentInitials;
window.agentBg = agentBg;
window.agentPhoto = agentPhoto;
window.fmtPrice = fmtPrice;
