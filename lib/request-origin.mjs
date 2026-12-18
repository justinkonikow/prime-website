// Public origin for redirects and the Secure cookie flag.
// Render's internal request URL is https://0.0.0.0:$PORT and must not be used.

function usableOrigin(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (!url.hostname || url.hostname === '0.0.0.0') return '';
    return url.origin;
  } catch {
    return '';
  }
}

function firstHeader(request, name) {
  return String(request?.headers?.get?.(name) || '').split(',')[0].trim();
}

function usableHost(value) {
  if (!value || value.length > 255 || /[\s/@\\]/.test(value)) return '';
  const hostname = value.replace(/^\[|\]$/g, '').split(':')[0];
  if (!hostname || hostname === '0.0.0.0') return '';
  return value;
}

export function getRequestOrigin(request, env = process.env) {
  for (const name of ['SITE_ORIGIN', 'PUBLIC_ORIGIN']) {
    const configured = typeof env?.[name] === 'string' ? env[name].trim() : '';
    const origin = configured ? usableOrigin(configured) : '';
    if (origin) return origin;
  }
  const proto = firstHeader(request, 'x-forwarded-proto').toLowerCase();
  const forwardedHost = usableHost(firstHeader(request, 'x-forwarded-host'));
  if ((proto === 'https' || proto === 'http') && forwardedHost) return proto + '://' + forwardedHost;
  const host = usableHost(firstHeader(request, 'host'));
  if (host) {
    const scheme = proto === 'https' || proto === 'http' ? proto : 'http';
    return scheme + '://' + host;
  }
  return usableOrigin(request?.url) || 'http://127.0.0.1:3000';
}

export function requestIsSecure(request, env = process.env) {
  return getRequestOrigin(request, env).startsWith('https:');
}

export function publicUrl(request, pathname, env = process.env) {
  return new URL(pathname, getRequestOrigin(request, env) + '/');
}
