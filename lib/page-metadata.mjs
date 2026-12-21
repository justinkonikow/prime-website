import articles from './article-metadata.json' with { type: 'json' };
import guides from './county-guides.json' with { type: 'json' };
import { COUNTY_SCOPES } from './geography.mjs';
import communities from './communities.json' with { type: 'json' };

const pages = {
  '/new-development': ['New Homes for Sale | PRIME Real Estate', 'Explore Crown Homes at Sunningdale Court in London and Landings Port Stanley. Contact PRIME about current options and your new-home plans.'],
  '/': ['PRIME Real Estate | Southwestern Ontario', 'Search available Southwestern Ontario properties and contact PRIME about buying, selling or a home valuation.'],
  '/listings': ['Property Search | PRIME Real Estate', 'Search available properties by location, price and property category, or ask PRIME for help with your search.'],
  '/communities': ['Southwestern Ontario Communities | PRIME Real Estate', 'Explore PRIME community pages and available property searches across Southwestern Ontario.'],
  '/sellers': ['Selling Your Property | PRIME Real Estate', 'Discuss selling your property, a home valuation and a marketing strategy with PRIME.'],
  '/home-valuation': ['Home Valuation | PRIME Real Estate', 'Request a property valuation from PRIME. Share your address and discuss your property and local comparables.'],
  '/our-team': ['Our Team | PRIME Real Estate', 'Meet the PRIME team and contact an agent about buying or selling a property.'],
  '/join-prime': ['Join PRIME | PRIME Real Estate', 'Learn about PRIME and contact the team about working with the brokerage.'],
  '/member-workspace': ['Member Workspace | PRIME Real Estate', 'PRIME staff workspace for assigned residential consumer-service cases.'],
  '/account': ['Free account | PRIME Real Estate', 'Create a free account to see sold prices nearby and save homes. Email verification signs you in.'],
  '/contact-us': ['Contact PRIME Real Estate', 'Contact PRIME about buying, selling, renting or investing in property.'],
  '/market-insights': ['Market Insights | PRIME Real Estate', 'Discuss a neighbourhood market update and your property questions with PRIME.'],
  '/blog': ['PRIME Blog | PRIME Real Estate', 'Read property and real estate perspectives from PRIME.'],
  '/prime-life': ['PRIME Life | PRIME Real Estate', 'Read property and real estate perspectives from PRIME.'],
  '/prime-privacy-policy': ['Privacy Notice | PRIME Real Estate', 'Learn how PRIME handles website inquiries, contact details and service providers.'],
};
export const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function pageMetadata(pathname) {
  const path = pathname.replace(/\/$/, '') || '/';
  const article = articles.find(post => path === '/blog/' + post.slug);
  if (article) return { path, title: article.title + ' | PRIME', description: (article.archive === false ? 'Published ' : 'From the PRIME archive, published ') + article.date.slice(0, 10) + ': ' + article.title, article };
  const community = communities.find(([slug]) => path === '/communities/' + slug);
  if (community) return { path, title: community[1] + ' Homes for Sale | PRIME Real Estate', description: 'Explore available ' + community[1] + ' listings and contact PRIME about buying a property or requesting a valuation.', community };
  return pages[path] ? { path, title: pages[path][0], description: pages[path][1] } : null;
}
export function countyGuideMarkup(slug) {
  if (!Object.hasOwn(guides, slug)) return '';
  const guide = guides[slug];
  const link = item => '<a href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(item.title) + '</a>';
  const scope = COUNTY_SCOPES[guide.name] || [];
  return '<section class="county-guide" aria-labelledby="county-guide-title"><div class="eyebrow">Plan your property search</div><h2 id="county-guide-title">A practical guide to ' + escapeHtml(guide.name) + '</h2><p>' + escapeHtml(guide.overview) + '</p><h3>Understand the search area</h3><p>' + escapeHtml(guide.geography) + ' ' + link(guide.source) + '.</p><h3>Narrow your search by municipality</h3><div class="chips">' + scope.map(city => '<a class="button secondary" href="/listings?city=' + escapeHtml(encodeURIComponent(city)) + '">' + escapeHtml(city) + '</a>').join('') + '</div><h3>Questions to discuss with PRIME</h3><ul>' + guide.questions.map(question => '<li>' + escapeHtml(question) + '</li>').join('') + '</ul><p>Share your preferred area, property category and requirements using the buying-assistance request on this page. Listing availability is limited to the connected provider’s coverage.</p><h3>Official local resources</h3><p>' + link(guide.resource) + '</p><small>Geography and resource links checked October 11, 2026. Confirm property-specific details with the relevant municipality or provider.</small></section>';
}
export function communityMarkup(metadata) {
  if (!metadata) return '';
  const nav = '<nav aria-label="Main navigation"><a href="/">PRIME Real Estate</a> · <a href="/listings">Listings</a> · <a href="/featured-listings">Featured Listings</a> · <a href="/communities">Communities</a> · <a href="/contact-us">Contact PRIME</a></nav>';
  if (metadata.path === '/communities') return '<div class="prime-app-shell">' + nav + '<main class="page"><h1>Explore Southwestern Ontario communities.</h1><p>Browse available property searches and contact PRIME about your next move.</p><ul>' + communities.map(([slug, name]) => '<li><a href="/communities/' + slug + '">' + escapeHtml(name) + '</a></li>').join('') + '</ul></main></div>';
  if (!metadata.community) return '';
  const [, name, city] = metadata.community;
  return '<div class="prime-app-shell">' + nav + '<main class="page"><div class="eyebrow">Your next neighbourhood</div><h1>' + escapeHtml(name) + '</h1><p>Explore current listings and ask a local PRIME agent about this community.</p><a class="button" href="/listings?city=' + escapeHtml(encodeURIComponent(city)) + '">Browse ' + escapeHtml(name) + ' listings</a><section class="notice"><h2>Planning your next move in ' + escapeHtml(name) + '?</h2><p>Tell us what you’re looking for, or request a valuation for a property you’re considering selling.</p><a class="button" href="/contact-us">Talk to PRIME</a> <a class="button" href="/home-valuation">What&apos;s my home worth?</a></section>' + countyGuideMarkup(metadata.community[0]) + '<noscript><p>Online search and inquiry forms require JavaScript. Call <a href="tel:+15194739992">519-473-9992</a> or email <a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a>.</p></noscript></main></div>';
}
export function publishedArticleMarkup(metadata, posts = []) {
  if (!metadata) return '';
  const nav = '<nav aria-label="Main navigation"><a href="/">PRIME Real Estate</a> · <a href="/blog">PRIME blog</a> · <a href="/contact-us">Contact PRIME</a></nav>';
  if (metadata.path === '/blog' || metadata.path === '/prime-life') return '<div class="prime-app-shell">' + nav + '<main class="page narrow"><h1>The PRIME blog</h1>' + articles.map(post => '<article class="blog-card"><h2><a href="/blog/' + escapeHtml(post.slug) + '">' + escapeHtml(post.title) + '</a></h2><small>Published ' + escapeHtml(post.date.slice(0, 10)) + '</small></article>').join('') + '</main></div>';
  if (!metadata.article) return '';
  const post = posts.find(post => post.slug === metadata.article.slug);
  if (!post) return '';
  // Existing published archive HTML was inspected. Active embeds must not
  // gain execution merely because the article now also renders on the server.
  const content = String(post.content || '');
  if (/<\s*(script|iframe|object|embed|form|svg)\b|\bon[a-z]+\s*=|javascript\s*:/i.test(content)) return '';
  return '<div class="prime-app-shell">' + nav + '<main class="page narrow"><div class="eyebrow">PRIME perspectives</div><h1>' + escapeHtml(post.title) + '</h1><p class="article-date">' + (post.archive === false ? 'Published ' : 'From the PRIME archive · Published ') + escapeHtml(post.date.slice(0, 10)) + '</p><article class="blog-article">' + content + '</article><section class="notice"><h2>Planning your next move?</h2><p>Discuss your property questions and current plans with PRIME.</p><a class="button" href="/contact-us">Contact PRIME</a></section></main></div>';
}
export function preparePageHtml(html, pathname, status = 200, posts = []) {
  const metadata = status === 200 ? pageMetadata(pathname) : null;
  const title = status === 404 ? 'Page Not Found | PRIME Real Estate' : metadata?.title;
  if (title) html = html.replace(/<title>[\s\S]*?<\/title>/i, '<title>' + escapeHtml(title) + '</title>');
  if (metadata) html = html.replace('</head>', '<meta name="description" content="' + escapeHtml(metadata.description) + '"><link rel="canonical" href="https://www.primebrokerage.ca' + escapeHtml(metadata.path) + '"></head>');
  const content = communityMarkup(metadata) || publishedArticleMarkup(metadata, posts);
  return content ? html.replace('<div id="root"></div>', '<div id="root">' + content + '</div>') : html;
}
