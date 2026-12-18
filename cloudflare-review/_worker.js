// Existing prime-staging Pages project only. No domain/DNS changes or secrets.
const SITE = 'prototype.primebrokerage.ca';
const BACKEND = 'https://prime-website-backend.onrender.com';
const reviewHeaders = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

export function createPrototypeProxy(fetcher = fetch) {
  return async request => {
    const incoming = new URL(request.url);
    if (incoming.hostname !== SITE) {
      const pagesAlias = incoming.hostname === 'prime-staging.pages.dev' || incoming.hostname.endsWith('.prime-staging.pages.dev');
      if (!pagesAlias || !['GET', 'HEAD'].includes(request.method))
        return new Response('Use the PRIME prototype website.', { status: 421, headers: reviewHeaders });
      incoming.protocol = 'https:';
      incoming.hostname = SITE;
      incoming.port = '';
      return new Response(null, { status: 302, headers: { ...reviewHeaders, Location: incoming.href } });
    }
    if (incoming.protocol !== 'https:') {
      incoming.protocol = 'https:';
      return new Response(null, { status: 308, headers: { ...reviewHeaders, Location: incoming.href } });
    }
    const destination = new URL(BACKEND);
    destination.pathname = incoming.pathname;
    destination.search = incoming.search;
    const headers = new Headers(request.headers);
    headers.delete('host');
    headers.set('X-Forwarded-Host', SITE);
    headers.set('X-Forwarded-Proto', 'https');
    try {
      const forwarded = new Request(destination, request);
      const upstream = await fetcher(new Request(forwarded, { headers, redirect: 'manual' }));
      const result = new Response(upstream.body, upstream);
      for (const [key, value] of Object.entries(reviewHeaders)) result.headers.set(key, value);
      return result;
    } catch {
      return new Response('The PRIME preview is temporarily unavailable. Please retry or contact info@primebrokerage.ca / 519 473 9992.',
        { status: 503, headers: { ...reviewHeaders, 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  };
}

export default { fetch: createPrototypeProxy() };
