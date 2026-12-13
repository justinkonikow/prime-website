// Shared listing + agent + brief mock data for the homepage explorations.

const HOME_LISTINGS = [
  {
    id: 'l-204mich',
    address: '204 Michigan Ave',
    city: 'London, ON',
    price: 1245000,
    beds: 4, baths: 3, sqft: 2840,
    status: 'JUST LISTED',
    img: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=1600&q=80',
  },
  {
    id: 'l-grandbend-22',
    address: '22 Lakeview Dr',
    city: 'Grand Bend, ON',
    price: 1895000,
    beds: 5, baths: 4, sqft: 3640,
    status: 'JUST LISTED',
    img: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1600&q=80',
  },
  {
    id: 'l-lucan-rural',
    address: '8412 Richmond St',
    city: 'Lucan, ON',
    price: 875000,
    beds: 3, baths: 2, sqft: 1980,
    status: 'OPEN SAT',
    img: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1600&q=80',
  },
  {
    id: 'l-ilderton-7',
    address: '7 Heritage Ln',
    city: 'Ilderton, ON',
    price: 1125000,
    beds: 4, baths: 3, sqft: 2410,
    status: 'PRICE CUT',
    img: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1600&q=80',
  },
  {
    id: 'l-exeter-12',
    address: '12 Main St N',
    city: 'Exeter, ON',
    price: 689000,
    beds: 3, baths: 2, sqft: 1640,
    status: 'JUST LISTED',
    img: 'https://images.unsplash.com/photo-1599809275671-b5942cabc7a2?w=1600&q=80',
  },
  {
    id: 'l-london-old-south',
    address: '481 Wortley Rd',
    city: 'London, ON',
    price: 1395000,
    beds: 4, baths: 4, sqft: 2980,
    status: 'JUST LISTED',
    img: 'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?w=1600&q=80',
  },
];

// Featured agents for the consumer home variants — real names + photos from
// primebrokerage.ca. `region` and `title` mirror what the live site shows
// (everyone "Realtor®" except Justin & Shannon). No invented specialties.
const HOME_AGENTS = [
  { id: 'a-jk',  name: 'Justin Konikow & Shannon Grogan', region: 'London', specialty: 'Realtor® · Broker of Record', img: '/shared/assets/agents/jk.png' },
  { id: 'a-bf',  name: 'Betty Fordyce',         region: 'London', specialty: 'Realtor®', img: '/shared/assets/agents/bf.png' },
  { id: 'a-rh',  name: 'Roger Horvath',         region: 'London', specialty: 'Realtor®', img: '/shared/assets/agents/rh.png' },
  { id: 'a-jv',  name: 'Julie Varley',          region: 'London', specialty: 'Realtor®', img: '/shared/assets/agents/jv.png' },
];

const HOME_BRIEFS = [
  {
    id: 'b-2604',
    issue: 'Issue №14',
    date: 'Apr 28, 2026',
    title: 'Rates held. London inventory up 11 percent. Buyers who waited are the ones writing offers now.',
    excerpt: 'A read on the back half of 2026 from the ground in SWO. Why the headline narrative is wrong on inventory, what we are watching in Grand Bend cottages, and the three streets in Old South where days-on-market collapsed last week.',
  },
  {
    id: 'b-2603',
    issue: 'Issue №13',
    date: 'Apr 14, 2026',
    title: 'The cottage trade in Grand Bend is bifurcating. Here is the line.',
    excerpt: 'Sub-$1M moves in 18 days. Above $2M sits 90 plus. The middle has gone quiet. What it means for sellers timing this summer.',
  },
  {
    id: 'b-2602',
    issue: 'Issue №12',
    date: 'Mar 31, 2026',
    title: 'Lucan, Exeter, Ailsa Craig: the rural premium is not a bubble.',
    excerpt: 'Three years of sold data on the SWO rural footprint. What is structural, what is cyclical, and where the next 18 months go.',
  },
];

const HOME_COMMUNITIES = [
  { name: 'London',       avg: 745000, sold: 412, dom: 22, img: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=1200&q=80' },
  { name: 'Grand Bend',   avg: 1480000, sold: 88, dom: 38, img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&q=80' },
  { name: 'Lucan',        avg: 820000, sold: 41, dom: 26, img: 'https://images.unsplash.com/photo-1500076656116-558758c991c1?w=1200&q=80' },
  { name: 'Exeter',       avg: 690000, sold: 34, dom: 31, img: 'https://images.unsplash.com/photo-1449844908441-8829872d2607?w=1200&q=80' },
  { name: 'Ailsa Craig',  avg: 615000, sold: 22, dom: 35, img: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1200&q=80' },
  { name: 'Ilderton',     avg: 935000, sold: 29, dom: 24, img: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=1200&q=80' },
];

const fmtPrice = (n) => '$' + n.toLocaleString('en-CA');

window.HOME_LISTINGS = HOME_LISTINGS;
window.HOME_AGENTS = HOME_AGENTS;
window.HOME_BRIEFS = HOME_BRIEFS;
window.HOME_COMMUNITIES = HOME_COMMUNITIES;
window.fmtPrice = fmtPrice;
