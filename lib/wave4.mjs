import { AGENTS } from './roster.mjs';
import { projectPages } from './seo-catalog.mjs';

export const PROJECTS = [
  {
    slug: 'sunningdale-court',
    name: 'Sunningdale Court',
    place: 'North London',
    builder: 'Crown Homes',
    status: 'Now Selling',
    image: '/images/areas/area-london.jpg',
    alt: 'Downtown London streetscape photographed by PRIME Media',
    summary: 'Custom-home options with Crown Homes in north London, south of Sunningdale Road between Medway Valley and Wonderland Road.',
  },
  {
    slug: 'landings-port-stanley',
    name: 'Landings Port Stanley',
    place: 'Port Stanley',
    builder: 'Domus Developments',
    status: 'Now Selling',
    image: '/images/areas/area-port-stanley.jpg',
    alt: 'Port Stanley Main Beach photographed by PRIME Media',
    summary: 'Bungalow townhomes in Port Stanley, with main-floor living and basement space for storage or guests.',
  },
  {
    slug: 'the-chase-at-deer-ridge-bayfield',
    name: 'The Chase at Deer Ridge',
    place: 'Bayfield',
    builder: 'PRIME new development desk',
    status: 'Pre-construction',
    image: '/images/communities/poi-huron-county.jpg',
    alt: 'Huron County lighthouse photographed by PRIME Media',
    summary: 'A Bayfield project page. Current floor plans, pricing, and timing are confirmed with the PRIME team before you plan.',
  },
  {
    slug: 'halcyon-homes-heathwoods-lambeth',
    name: 'Heathwoods Lambeth',
    place: 'Lambeth',
    builder: 'Halcyon Homes',
    status: 'Pre-construction',
    image: '/images/communities/poi-byron-springbank.jpg',
    alt: 'Springbank Park and the Thames River photographed by PRIME Media',
    summary: 'A Lambeth new-home community. Ask for the current lots, elevations, and timing.',
  },
  {
    slug: 'south-of-main-grand-bend',
    name: 'South of Main Grand Bend',
    place: 'Grand Bend',
    builder: 'PRIME new development desk',
    status: 'Move-in Ready',
    image: '/images/areas/area-grand-bend.jpg',
    alt: 'Grand Bend pier at sunset photographed by PRIME Media',
    summary: 'New homes near the Grand Bend beach and marina. Confirm availability before you visit.',
  },
  {
    slug: 'kent-villas-lucan',
    name: 'Kent Villas Lucan',
    place: 'Lucan',
    builder: 'PRIME new development desk',
    status: 'Now Selling',
    image: '/images/communities/poi-south-huron.jpg',
    alt: 'South Huron streetscape photographed by PRIME Media',
    summary: 'A Lucan villa community. Ask for current plans, pricing, and occupancy timing.',
  },
];

export function projectBySlug(slug) {
  const known = PROJECTS.find(project => project.slug === slug);
  if (known) return known;
  const page = projectPages().find(item => item.segments[1] === slug);
  if (!page) return null;
  return {
    slug,
    name: page.h1,
    place: page.communityName || 'Southwestern Ontario',
    builder: 'PRIME new development desk',
    status: 'Pre-construction',
    image: '/images/areas/area-london.jpg',
    alt: 'Downtown London streetscape photographed by PRIME Media',
    summary: page.description,
  };
}

export function projectCatalog() {
  const seen = new Set(PROJECTS.map(project => project.slug));
  const extra = projectPages()
    .map(page => projectBySlug(page.segments[1]))
    .filter(project => project && !seen.has(project.slug));
  return [...PROJECTS, ...extra.filter(Boolean)];
}

const SPECIALTIES = {
  'justin-konikow': ['Residential and luxury', 'Waterfront', 'Farms and rural', 'Commercial', 'New development'],
  'sam-gerofsky': ['Residential', 'London neighbourhoods'],
  'julie-varley': ['Residential', 'Buyer representation'],
};

export function agentProfile(slug) {
  const agent = AGENTS.find(item => item.slug === slug);
  if (!agent) return null;
  const founder = agent.slug === 'justin-konikow';
  return {
    ...agent,
    specialties: SPECIALTIES[agent.slug] || ['Residential', 'Southwestern Ontario'],
    areas: founder
      ? ['London', 'Middlesex County', 'Elgin County', 'Lake Huron', 'Lake Erie', 'Huron County']
      : ['London', 'Middlesex County', 'Southwestern Ontario'],
    benefits: founder
      ? [
        'Buyers get a specialist who can compare neighbourhoods, shoreline, farm, and commercial searches in one conversation.',
        'Sellers get in-house media, pricing context, and a launch plan built around the property and the local buyer pool.',
        'Recognition is useful because it shows the marketing and negotiation standard a client can expect, not as a personal trophy.',
      ]
      : [
        'Buyers get a local Realtor who can narrow the search and explain the next showing or offer step.',
        'Sellers get brokerage support for pricing, media, and follow-up through the PRIME team.',
        'Every inquiry is handled through the brokerage, so the next step stays clear.',
      ],
  };
}

export function blogPhoto(slug) {
  return BLOG_PHOTOS[slug] || null;
}

export const BLOG_PHOTOS = {
  'moving-to-sarnia-and-lambton-shores-family-relocation-guide': {
    src: '/images/communities/poi-sarnia.jpg',
    alt: 'Sarnia bridge and waterfront photographed by PRIME Media',
    category: 'Relocation',
  },
  'signs-that-now-is-the-time-to-sell-your-home': {
    src: '/images/areas/area-london.jpg',
    alt: 'Downtown London streetscape photographed by PRIME Media',
    category: 'Selling',
  },
  'remodeling-projects-that-will-boost-your-homes-value': {
    src: '/images/communities/poi-oxford-county.jpg',
    alt: 'Oxford County landmark photographed by PRIME Media',
    category: 'Selling',
  },
  'tips-for-first-time-homebuyers': {
    src: '/images/areas/area-port-stanley.jpg',
    alt: 'Port Stanley Main Beach photographed by PRIME Media',
    category: 'Buying',
  },
};
