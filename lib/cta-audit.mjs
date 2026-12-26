function hrefOf(tag) {
  const match = tag.match(/\bhref=(?:\{)?["']([^"']+)["']/);
  return match ? match[1] : '';
}

export function auditCtaGroups(source) {
  const errors = [];
  const pattern = /data-cta-group="([^"]+)"([\s\S]*?)\n\s*<\/(?:div|nav|section)>/g;
  let found = 0;
  for (const match of source.matchAll(pattern)) {
    found += 1;
    const name = match[1];
    const chunk = match[2];
    const tags = chunk.match(/<(?:a|Link|button)\b[^>]*>/g) || [];
    const ctas = tags.filter(tag => /data-cta=/.test(tag));
    const primary = ctas.filter(tag => /data-cta="primary"/.test(tag));
    const secondary = ctas.filter(tag => /data-cta="secondary"/.test(tag));
    if (primary.length > 1) errors.push(name + ' has ' + primary.length + ' primary CTAs');
    if (secondary.length > 1) errors.push(name + ' has ' + secondary.length + ' secondary CTAs');
    const hrefs = ctas.map(hrefOf).filter(Boolean);
    const seen = new Set();
    for (const href of hrefs) {
      if (seen.has(href)) errors.push(name + ' repeats ' + href);
      seen.add(href);
    }
  }
  return { groups: found, errors };
}

function destination(href) {
  const path = href.split('?')[0].split('#')[0].replace(/\/$/, '') || '/';
  if (path === '/account') return '/account';
  return href;
}

export function duplicateDestinationsInSections(html) {
  const duplicates = [];
  const parts = String(html).split(/<(?:section|aside|nav)\b/i).slice(1);
  parts.forEach((part, index) => {
    const body = part.split(/<\/(?:section|aside|nav)>/i)[0];
    const tags = body.match(/<(?:a|Link)\b[^>]*>/gi) || [];
    const hrefs = tags
      .filter(tag => /(?:\bclass|\bclassName)=["'][^"']*\bbutton\b|data-cta=/.test(tag))
      .map(tag => {
        const match = tag.match(/\bhref=(?:\{)?["']([^"']+)["']/);
        return match ? destination(match[1]) : '';
      })
      .filter(Boolean);
    const seen = new Set();
    for (const href of hrefs) {
      if (seen.has(href)) duplicates.push('section ' + (index + 1) + ' repeats ' + href);
      seen.add(href);
    }
  });
  return duplicates;
}

function roleOf(href) {
  const path = String(href || '').split('?')[0].split('#')[0].replace(/\/$/, '') || '/';
  if (path === '/buyers' || path === '/listings' || path === '/alerts') return 'buyer';
  if (path === '/home-valuation' || path === '/sellers') return 'seller';
  return '';
}

export function buyerSellerCtaErrors(source) {
  const errors = [];
  const parts = String(source).split(/<section\b/i).slice(1);
  parts.forEach((part, index) => {
    const body = part.split(/<\/section>/i)[0];
    const tags = body.match(/<(?:a|Link)\b[^>]*>/gi) || [];
    const ctas = tags.filter(tag => /data-cta=|(?:\bclass|\bclassName)=["'][^"']*\bbutton\b/.test(tag));
    const roles = ctas.map(tag => roleOf(hrefOf(tag))).filter(Boolean);
    const buyers = roles.filter(role => role === 'buyer').length;
    const sellers = roles.filter(role => role === 'seller').length;
    if (buyers > 1) errors.push('section ' + (index + 1) + ' has ' + buyers + ' buyer CTAs');
    if (sellers > 1) errors.push('section ' + (index + 1) + ' has ' + sellers + ' seller CTAs');
  });
  return errors;
}
