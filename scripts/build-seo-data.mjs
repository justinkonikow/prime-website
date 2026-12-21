import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://www.primebrokerage.ca';

export const OMITTED_PATHS = ['/test', '/test-2', '/neighborhood/rancho-santa-fe'];

const BLOCKED_ROOT = new Set([
  'sold', 'api', 'agents', 'about', 'contact', 'privacy', 'buyers', 'sellers', 'investing',
  'join', 'blog', 'listings', 'communities', 'new-development', 'home-valuation', 'our-team',
  'contact-us', 'prime-privacy-policy', 'testimonials', 'account', 'sitemap.xml', 'robots.txt',
]);

const STATIC_ROOTS = new Set([
  'market-insights', 'home-valuation', 'communities', 'listings', 'our-team', 'contact-us',
  'testimonials', 'prime-privacy-policy', 'new-development', 'buyers', 'sellers', 'investing',
  'join', 'about', 'blog', 'agents', 'sold', 'contact', 'privacy', 'account',
]);

const CONTAINED = {
  'grand-bend': 'Lambton Shores',
  exeter: 'South Huron',
};

const PROJECTS = [
  ['the-chase-at-deer-ridge-bayfield', 'The Chase at Deer Ridge', 'bayfield'],
  ['halcyon-homes-heathwoods-lambeth', 'Halcyon Homes Heathwoods', 'london'],
  ['landings-port-stanley', 'Landings', 'port-stanley'],
  ['south-of-main-grand-bend', 'South of Main', 'grand-bend'],
  ['sunningdale-court', 'Sunningdale Court', 'london'],
  ['kent-villas-lucan', 'Kent Villas', 'lucan'],
  ['westwood-estates-parkhill', 'Westwood Estates', 'huron-county'],
];

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(cell); cell = ''; }
    else if (char === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (char !== '\r') cell += char;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  const [header, ...body] = rows.filter(item => item.some(value => value !== ''));
  return body.map(item => Object.fromEntries(header.map((key, index) => [key, item[index] || ''])));
}

function nameFromSlug(slug) {
  if (slug === 'st-thomas') return 'St. Thomas';
  if (slug === 'chatham-kent') return 'Chatham-Kent';
  return slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function titleCase(phrase) {
  const small = new Set(['for', 'and', 'in', 'of', 'to', 'a', 'the', 'or']);
  return phrase.split(' ').filter(Boolean).map((word, index) => {
    if (word === 'st.') return 'St.';
    if (index > 0 && small.has(word)) return word;
    return word.charAt(0).toUpperCase() + word.slice(1);
  }).join(' ');
}

function keywordPhrase(keyword) {
  return keyword.split('(')[0].replace(/\s+/g, ' ').trim();
}

function fitTitle(title) {
  let text = title.replace(/\s+/g, ' ').trim();
  if (text.length <= 60) return text;
  text = text.replace(/ - PRIME Real Estate$/, ' - PRIME').replace(/ - PRIME Commercial$/, ' - PRIME');
  if (text.length <= 60) return text;
  const cut = text.slice(0, 60);
  const space = cut.lastIndexOf(' ');
  return (space >= 40 ? cut.slice(0, space) : cut).replace(/[-|]\s*$/, '').trim();
}

export function fitDescription(text) {
  let value = text.replace(/\s+/g, ' ').trim();
  const pads = [
    ' Call PRIME at 519 473 9992.',
    ' Email info@primebrokerage.ca.',
    ' Ask the PRIME team.',
  ];
  for (const pad of pads) {
    if (value.length >= 130) break;
    value += pad;
  }
  if (value.length > 155) {
    const cut = value.slice(0, 155);
    const space = cut.lastIndexOf(' ');
    value = space >= 130 ? cut.slice(0, space) : cut;
  }
  return value.replace(/[.,;:\s]+$/, '') + '.';
}

function segmentsOf(url) {
  return url.split('/').filter(Boolean);
}

function assetLabel(segment) {
  if (segment === 'residential') return 'Residential';
  if (segment === 'waterfront') return 'Waterfront';
  if (segment === 'vacant-land') return 'Vacant Land';
  if (segment === 'commercial') return 'Commercial';
  return nameFromSlug(segment);
}

export function buildSeoData() {
  const table = parseCsv(fs.readFileSync(path.join(root, 'content/seo/page-table.csv'), 'utf8'));
  const redirects = parseCsv(fs.readFileSync(path.join(root, 'content/seo/redirect-map.csv'), 'utf8'));
  const concrete = table.filter(row => row.url.startsWith('/') && !row.url.includes('{') && !row.url.includes(' and '));
  const hubs = new Map();
  for (const row of concrete) {
    if (row.page_type === 'Community hub') hubs.set(segmentsOf(row.url)[0], nameFromSlug(segmentsOf(row.url)[0]));
  }

  const pages = concrete.map(row => {
    const url = row.url.endsWith('/') ? row.url : row.url + '/';
    const segments = segmentsOf(url);
    const community = hubs.has(segments[0]) ? segments[0] : '';
    const communityName = community ? hubs.get(community) : '';
    const asset = ['residential', 'waterfront', 'vacant-land', 'commercial'].includes(segments.at(-1))
      && (row.page_type === 'Community x asset class' || (segments.length === 1 && row.page_type.startsWith('Asset class hub')))
      ? segments.at(-1) : '';
    const brand = ' | PRIME Real Estate';
    const withBrand = subject => (subject + brand).replace(/\s+/g, ' ').trim();
    let h1 = titleCase(keywordPhrase(row.primary_keyword || 'PRIME Real Estate'));
    let title = h1 + ' - PRIME Real Estate';
    if (row.page_type === 'Community hub') {
      h1 = communityName + ' Real Estate';
      title = withBrand(communityName + ' Homes for Sale');
    } else if (row.page_type === 'Community x asset class' && asset === 'residential') {
      h1 = communityName + ' Homes for Sale';
      title = withBrand(communityName + ' Resale Homes');
    } else if (row.page_type === 'Community x asset class' && asset === 'waterfront') {
      h1 = communityName + ' Waterfront Homes and Cottages for Sale';
      title = withBrand(communityName + ' Waterfront Homes');
    } else if (row.page_type === 'Community x asset class' && asset === 'vacant-land') {
      h1 = communityName + ' Vacant Land for Sale';
      title = withBrand(communityName + ' Land for Sale');
    } else if (row.page_type === 'Community x asset class' && asset === 'commercial') {
      h1 = communityName + ' Commercial Real Estate';
      title = withBrand(communityName + ' Commercial Property');
    } else if (url === '/residential/') {
      h1 = 'Homes for Sale in Southwestern Ontario';
      title = withBrand('Southwestern Ontario Homes for Sale');
    } else if (url === '/waterfront/') {
      h1 = 'Lake Huron Waterfront Homes for Sale';
      title = withBrand('Lake Huron Waterfront Homes');
    } else if (url === '/vacant-land/') {
      h1 = 'Vacant Land for Sale in Southwestern Ontario';
      title = withBrand('Southwestern Ontario Land for Sale');
    } else if (url === '/commercial/') {
      h1 = 'Commercial Real Estate in Southwestern Ontario';
      title = withBrand('Commercial Real Estate');
    } else if (url === '/farms/') {
      h1 = 'Farms';
      title = withBrand('Farms and Land for Sale');
    } else if (url === '/') {
      h1 = 'Find your next home in southwestern Ontario.';
      title = 'PRIME Real Estate Brokerage | Southwestern Ontario';
    }
    title = fitTitle(title).replace(/\bPrime\b/g, 'PRIME');
    h1 = h1.replace(/\bPrime\b/g, 'PRIME');
    const place = communityName || 'Southwestern Ontario';
    const assetName = asset ? assetLabel(asset).toLowerCase() : 'real estate';
    const description = fitDescription(
      h1 + '. Ask the PRIME team about ' + place + ' ' + assetName + '.',
    );
    const needsCopy = row.priority === 'P1' && 'ABCDE'.includes(row.group);
    const copyApproved = row.priority !== 'HOLD' && !needsCopy;
    const crumbs = [{ name: 'Home', path: '/' }];
    let built = '';
    segments.forEach((segment, index) => {
      built = (built.endsWith('/') ? built : built + '/') + segment + '/';
      const hubName = hubs.get(segment);
      const name = index === 0 && hubName ? hubName : assetLabel(segment);
      crumbs.push({ name, path: built });
    });
    const rootSlug = segments[0] || '';
    const communityRoot = hubs.has(rootSlug) || row.page_type === 'Community hub' || row.page_type.startsWith('Asset class hub');
    const fallback = Boolean(rootSlug && communityRoot && BLOCKED_ROOT.has(rootSlug) && !STATIC_ROOTS.has(rootSlug));
    const handler = fallback ? 'fallback'
      : url === '/' || (segments.length === 1 && STATIC_ROOTS.has(segments[0])) ? 'static'
      : segments[0] === 'new-development' && segments.length > 1 ? 'project'
      : 'dynamic';
    return {
      path: fallback ? '/communities/' + segments.join('/') + '/' : url,
      requestedPath: url,
      fallback,
      pageType: row.page_type,
      priority: row.priority,
      group: row.group,
      primaryKeyword: keywordPhrase(row.primary_keyword),
      h1, title, description, copyApproved,
      community, communityName, assetClass: asset,
      breadcrumbs: crumbs,
      pageTemplate: row.page_type === 'Community hub' ? 'community_hub'
        : row.page_type === 'Community x asset class' ? 'community_asset'
        : row.page_type.startsWith('Asset class hub') ? 'asset_hub'
        : row.group === 'B' ? 'commercial_service'
        : row.group === 'E' ? 'guide' : 'supporting',
      handler,
      segments,
      valuationCta: row.page_type === 'Community hub' || row.page_type === 'Community x asset class',
      outboundCommercialSearch: url === '/commercial/properties/',
      showModules: 'ACD'.includes(row.group) || url === '/commercial/properties/' || (row.priority === 'P1' && handler === 'dynamic'),
      containedIn: CONTAINED[community] || '',
      body: '',
      related: [...row.internal_links.matchAll(/\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?/g)].map(match => {
        const value = match[0].endsWith('/') ? match[0] : match[0] + '/';
        return value;
      }),
    };
  });

  const known = new Set(pages.map(page => page.path));
  for (const page of pages) page.related = [...new Set(page.related)].filter(link => known.has(link) && link !== page.path).slice(0, 8);

  for (const [slug, name, community] of PROJECTS) {
    const projectPath = '/new-development/' + slug + '/';
    const communityName = hubs.get(community) || nameFromSlug(community);
    pages.push({
      path: projectPath,
      requestedPath: projectPath,
      fallback: false,
      pageType: 'New development project',
      priority: 'P2',
      group: 'F',
      primaryKeyword: name.toLowerCase(),
      h1: name,
      title: fitTitle(name + ' - PRIME Real Estate'),
      description: fitDescription(name + ' is a new-development project page for ' + communityName + '. Project details are not published yet.'),
      copyApproved: false,
      community, communityName, assetClass: '',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'New Development', path: '/new-development/' },
        { name, path: projectPath },
      ],
      pageTemplate: 'project',
      handler: 'project',
      segments: ['new-development', slug],
      valuationCta: false,
      outboundCommercialSearch: false,
      showModules: false,
      containedIn: '',
      body: '',
      related: ['/new-development/', '/' + community + '/'].filter(link => known.has(link) || link === '/new-development/'),
    });
  }

  applyOnPageSpecs(pages, known);

  const pathRedirects = [];
  const hostRedirects = [];
  const seen = new Set();
  function addPath(source, destination) {
    const from = source.replace(/\/+$/, '') || '/';
    if (OMITTED_PATHS.includes(from)) return;
    if (seen.has(from)) return;
    const destPath = destination.startsWith('http') ? new URL(destination).pathname : destination;
    const dest = destPath.endsWith('.xml') ? destPath : (destPath.endsWith('/') ? destPath : destPath + '/');
    if (from === dest.replace(/\/+$/, '') || from + '/' === dest) return;
    seen.add(from);
    pathRedirects.push({ source: from, destination: SITE + dest, statusCode: 301 });
  }

  for (const row of redirects) {
    let sourceUrl;
    try { sourceUrl = new URL(row.source_url); } catch { continue; }
    const sourcePath = sourceUrl.pathname.replace(/\/+$/, '') || '/';
    const host = sourceUrl.hostname.toLowerCase();
    if (row.http_status === '410' || row.http_status === 'n/a' || row.http_status === 'none') continue;
    if (row.http_status !== '301') continue;
    if (host.includes('idxbroker')) continue;
    let destination = row.new_url;
    if (!destination || destination === '(none)') continue;
    if (sourcePath === destination.replace(/\/+$/, '') || sourcePath + '/' === destination) {
      const fallback = (row.notes || '').match(/send to\s+(\/[a-z0-9\-/]+)/i);
      if (!fallback) continue;
      destination = fallback[1];
    }
    if (host === 'www.primebrokerage.ca' || host === 'primebrokerage.ca') addPath(sourcePath, destination);
    else hostRedirects.push({ host, source: sourcePath, destination: SITE + (destination.endsWith('/') ? destination : destination + '/') });
  }

  for (const [slug] of hubs) addPath('/communities/' + slug, '/' + slug + '/');
  addPath('/communities/chatham', '/chatham-kent/');
  addPath('/communities/woodstock', '/oxford-county/');
  addPath('/contact', '/contact-us/');
  addPath('/privacy', '/prime-privacy-policy/');
  addPath('/agents', '/our-team/');
  addPath('/agents/amanda-pittao', '/our-team/');
  pathRedirects.push({ source: '/listings/:slug', destination: SITE + '/listings/', statusCode: 301 });

  const fallbacks = pages.filter(page => page.fallback).map(page => page.requestedPath);
  return { pages, pathRedirects, hostRedirects, fallbacks, hubs: [...hubs.keys()] };
}

function applyOnPageSpecs(pages, known) {
  const specFile = path.join(root, 'content/seo/p1-onpage-specs.csv');
  if (!fs.existsSync(specFile)) return;
  for (const spec of parseCsv(fs.readFileSync(specFile, 'utf8'))) {
    const url = spec.url.endsWith('/') ? spec.url : spec.url + '/';
    let page = pages.find(item => item.path === url);
    if (!page) {
      if (spec.create !== 'yes') continue;
      const segments = url.split('/').filter(Boolean);
      const parent = String(spec.parent || '').replace(/^\/|\/$/g, '');
      page = {
        path: url,
        requestedPath: url,
        fallback: false,
        pageType: spec.page_type || 'Neighbourhood',
        priority: spec.priority || 'P2',
        group: 'N',
        primaryKeyword: spec.primary_keyword || '',
        h1: spec.h1,
        title: spec.seo_title,
        description: spec.meta_description,
        copyApproved: false,
        body: '',
        community: spec.community || segments[0] || '',
        communityName: spec.community_name || '',
        assetClass: spec.asset || '',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          ...(parent ? [{ name: spec.parent_name || parent, path: '/' + parent + '/' }] : []),
          { name: spec.h1, path: url },
        ],
        pageTemplate: 'supporting',
        handler: 'dynamic',
        segments,
        valuationCta: false,
        outboundCommercialSearch: false,
        showModules: false,
        containedIn: '',
        related: parent && known.has('/' + parent + '/') ? ['/' + parent + '/'] : [],
      };
      pages.push(page);
      known.add(url);
    }
    if (spec.seo_title) page.title = spec.seo_title;
    if (spec.meta_description) page.description = spec.meta_description;
    if (spec.h1) page.h1 = spec.h1;
    if (spec.primary_keyword) page.primaryKeyword = spec.primary_keyword;
    if (page.body === undefined) page.body = '';
  }
  for (const page of pages) if (page.body === undefined) page.body = '';
}

function main() {
  const data = buildSeoData();
  fs.writeFileSync(path.join(root, 'lib/seo-pages.json'), JSON.stringify(data.pages, null, 2) + '\n');
  fs.writeFileSync(path.join(root, 'lib/seo-redirects.json'), JSON.stringify(data.pathRedirects, null, 2) + '\n');
  fs.writeFileSync(path.join(root, 'lib/seo-hosts.json'), JSON.stringify(data.hostRedirects, null, 2) + '\n');
  const counts = {};
  for (const page of data.pages) {
    if ('ABCDE'.includes(page.group) && page.priority !== 'HOLD') counts[page.priority] = (counts[page.priority] || 0) + 1;
  }
  const bad = data.pages.filter(page => page.title.length > 60 || page.description.length < 130 || page.description.length > 155);
  console.log(JSON.stringify({
    pages: data.pages.length,
    counts,
    redirects: data.pathRedirects.length,
    hosts: data.hostRedirects.length,
    fallbacks: data.fallbacks,
    bad: bad.map(page => ({ path: page.path, title: page.title.length, description: page.description.length })),
  }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
