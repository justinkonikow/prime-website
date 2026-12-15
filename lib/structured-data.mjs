import { AGENTS } from './roster.mjs';

export const SERVICE_COUNTIES = [
  'Middlesex',
  'Huron',
  'Lambton',
  'Oxford',
  'Elgin',
  'Perth',
  'Chatham-Kent',
];

export const SITE = 'https://www.primebrokerage.ca';

export function areaServedEntries() {
  return SERVICE_COUNTIES.map(name => ({ '@type': 'AdministrativeArea', name }));
}

export function breadcrumbJsonLd(crumbs, path) {
  const page = path && path !== '/' ? (String(path).endsWith('/') ? path : path + '/') : '/';
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': SITE + page + '#breadcrumb',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: SITE + (crumb.path === '/' ? '/' : crumb.path),
    })),
  };
}

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': ['RealEstateAgent', 'Organization'],
    '@id': SITE + '/#organization',
    name: 'PRIME Real Estate Brokerage',
    url: SITE + '/',
    logo: SITE + '/shared/assets/prime-logo-navy.png',
    image: SITE + '/shared/assets/prime-logo-navy.png',
    telephone: '+1-519-473-9992',
    email: 'info@primebrokerage.ca',
    priceRange: '$$',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '302-200 Villagewalk Boulevard',
      addressLocality: 'London',
      addressRegion: 'ON',
      postalCode: 'N5X 0A6',
      addressCountry: 'CA',
    },
    areaServed: areaServedEntries(),
    sameAs: [
      'https://www.facebook.com/PrimeRealEstateBrokerage/',
      'https://www.instagram.com/primebrokerage.ca/',
      'https://www.youtube.com/@PrimeRealEstate',
      'https://www.linkedin.com/company/the-closers-real-estate-professionals',
    ],
  };
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': SITE + '/#website',
    url: SITE + '/',
    name: 'PRIME Real Estate Brokerage',
    publisher: { '@id': SITE + '/#organization' },
  };
}

export function agentJsonLd(agent) {
  if (!agent) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: agent.name,
    url: SITE + '/agents/' + agent.slug + '/',
    email: agent.email,
    ...(agent.phone ? { telephone: agent.phone } : {}),
    jobTitle: agent.title,
    worksFor: { '@type': 'Organization', name: 'PRIME Real Estate Brokerage', url: SITE },
  };
}

// Listing schema is withheld unless display of that record is explicitly approved.
// Sold and other-brokerage rows stay out of public structured data.
export function listingJsonLd(listing, env = process.env) {
  if (env.LISTING_DISPLAY_APPROVED !== '1') return null;
  if (!listing || listing.internetDisplay !== true || listing.addressDisplay !== true) return null;
  if (listing.soldPrice != null || listing.mlsStatus === 'Sold' || listing.status === 'sold') return null;
  if (!listing.listOfficeName || !/prime real estate/i.test(listing.listOfficeName)) return null;
  if (!listing.address || listing.price == null) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: listing.address,
    url: SITE + '/listings/' + encodeURIComponent(listing.id),
    description: 'Listing courtesy of ' + listing.listOfficeName + '.',
    offers: {
      '@type': 'Offer',
      price: listing.price,
      priceCurrency: 'CAD',
      availability: 'https://schema.org/InStock',
    },
  };
}

export function teamRoster() {
  return AGENTS;
}
