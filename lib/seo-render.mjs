import { SITE, pageJsonLd } from './seo-catalog.mjs';
import { visibleHeading } from './page-heading.mjs';

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

export function renderSeoPageHtml(page) {
  const crumbs = page.breadcrumbs.map((crumb, index) => {
    const last = index === page.breadcrumbs.length - 1;
    const label = escapeHtml(crumb.name);
    return last ? '<li>' + label + '</li>' : '<li><a href="' + escapeHtml(crumb.path) + '">' + label + '</a></li>';
  }).join('');
  const related = page.related.length
    ? '<nav aria-label="Related"><ul>' + page.related.map(link => {
      const label = link.split('/').filter(Boolean).map(part => part.replace(/-/g, ' ')).join(' / ');
      return '<li><a href="' + escapeHtml(link) + '">' + escapeHtml(label) + '</a></li>';
    }).join('') + '</ul></nav>'
    : '';
  const copy = page.body ? '<div class="seo-copy">' + escapeHtml(page.body) + '</div>' : '';
  const ask = page.communityName
    ? '<p id="recent-sales"><a href="#recent-sales">Ask for recent ' + escapeHtml(page.communityName) + ' sales</a></p>'
    : '';
  const modules = '';
  const valuation = page.valuationCta ? `
    <p><a class="button" href="/home-valuation/">Request a home valuation</a></p>
    <p><a href="tel:+15194739992">519 473 9992</a></p>
    <p><a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></p>` : '';
  const outbound = page.outboundCommercialSearch
    ? '<p><a href="https://primebrokerage.idxbroker.com/i/commercial-homes-for-sale">Open the commercial listing search</a>. This page links out to that search and does not embed it.</p>'
    : '';
  return `<main class="page" id="main" data-page-template="${escapeHtml(page.pageTemplate)}" data-community="${escapeHtml(page.community || '')}" data-asset-class="${escapeHtml(page.assetClass || '')}">
    <nav aria-label="Breadcrumb"><ol>${crumbs}</ol></nav>
    <h1>${escapeHtml(visibleHeading(page))}</h1>
    ${ask}
    ${copy}
    ${outbound}
    ${modules}
    ${valuation}
    ${related}
    <script type="application/ld+json">${JSON.stringify(pageJsonLd(page))}</script>
  </main>`;
}

export function renderDocument(page, env = {}) {
  const index = env.PRIME_PUBLIC === '1' && page.copyApproved && page.priority !== 'HOLD';
  return `<!doctype html><html lang="en-CA"><head>
    <title>${escapeHtml(page.title)}</title>
    <meta name="description" content="${escapeHtml(page.description)}">
    <link rel="canonical" href="${SITE}${page.path === '/' ? '/' : page.path}">
    <meta name="robots" content="${index ? 'index, follow' : 'noindex, nofollow'}">
  </head><body>${renderSeoPageHtml(page)}</body></html>`;
}
