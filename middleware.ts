import { NextResponse } from 'next/server';
import { getRequestOrigin } from './lib/request-origin.mjs';
import { hostRedirectTarget, lookupRedirect, publiclyIndexable } from './lib/seo-catalog.mjs';
import { isGonePath, isKeepPath } from './lib/approved-redirects.mjs';
import { slashlessApiRewrite } from './lib/api-rewrite.mjs';

export function middleware(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get('host') || url.host;
  const folded = hostRedirectTarget(host, url.pathname, process.env);
  if (folded) return NextResponse.redirect(folded, 301);
  if (isGonePath(url.pathname)) return new NextResponse('Gone', { status: 410 });
  const destination = lookupRedirect(url.pathname);
  if (destination) return NextResponse.redirect(getRequestOrigin(request) + destination, 301);
  const rewritten = slashlessApiRewrite(url.pathname);
  if (rewritten) {
    url.pathname = rewritten;
    return NextResponse.rewrite(url);
  }
  if (isKeepPath(url.pathname) && url.pathname !== '/' && !url.pathname.endsWith('/')) {
    url.pathname = url.pathname + '/';
    return NextResponse.rewrite(url);
  }
  const last = url.pathname.split('/').pop() || '';
  if (request.method === 'GET' && !url.pathname.endsWith('/') && !last.includes('.')) {
    const destination = new URL(url.pathname + '/' + url.search, getRequestOrigin(request) + '/');
    return NextResponse.redirect(destination, 308);
  }
  const response = NextResponse.next();
  const keys = [...url.searchParams.keys()];
  const filtered = keys.some(key => key === 'sid' || key.startsWith('utm_') || ['sort', 'price', 'bedrooms', 'baths', 'bounds', 'north', 'south', 'east', 'west', 'minLat', 'maxLat', 'minLng', 'maxLng', 'mapLat', 'mapLng', 'mapZoom'].includes(key));
  if (filtered || !publiclyIndexable(url.pathname, process.env)) {
    response.headers.set('X-Robots-Tag', filtered && process.env.PRIME_PUBLIC === '1' ? 'noindex, follow' : 'noindex, nofollow');
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|shared/|content/).*)'],
};
