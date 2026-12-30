import { readActiveMemberSession, readMemberSession, touchMemberSession } from './member-session.mjs';
import { revokeMemberSession } from './member-revocation.mjs';
import { cookieValue } from './request-cookie.mjs';
import { memberSoldResult, publicSoldResult } from './member-sold.mjs';
import { VowError } from './vow-client.mjs';
import { assertVowRateLimit } from './vow-rate-limit.mjs';
import { appendVowAudit, auditDirectory } from './vow-audit.mjs';
import { clientAddress } from './client-address.mjs';
import { publicUrl, requestIsSecure } from './request-origin.mjs';

function cookieHeader(token, { expires, maxAge, secure }) {
  const parts = [
    'prime_member=' + encodeURIComponent(token),
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (expires) parts.push('Expires=' + expires.toUTCString());
  if (maxAge !== undefined) parts.push('Max-Age=' + maxAge);
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export async function soldGet(request, env = process.env) {
  const now = Date.now();
  const current = cookieValue(request, 'prime_member');
  const active = await readActiveMemberSession(current, env, now);
  const touched = active ? touchMemberSession(current, env, now) : null;
  const session = touched?.payload || null;
  const query = Object.fromEntries(new URL(request.url).searchParams);
  try {
    assertVowRateLimit({ key: 'search:' + (session?.email || clientAddress(request, env)), limit: 30, windowMs: 10 * 60 * 1000 });
    const { mode, result } = await memberSoldResult(query, session, env);
    await appendVowAudit({
      directory: auditDirectory(env),
      action: 'vow.search',
      actor: session?.email || '',
      role: session?.role || '',
      detail: { city: result.city, count: result.displayableCount, capped: result.capped, ip: clientAddress(request, env), sessionId: session?.sid || '' },
    });
    const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
    if (touched) {
      headers['set-cookie'] = cookieHeader(touched.token, {
        expires: new Date(touched.payload.expiresAt),
        secure: requestIsSecure(request, env),
      });
    }
    return Response.json({ mode, ...publicSoldResult(result) }, { headers });
  } catch (error) {
    const status = error instanceof VowError ? error.status : 500;
    const message = error instanceof Error ? error.message : 'Sold search is unavailable.';
    return Response.json({ error: message }, { status, headers: { 'cache-control': 'no-store' } });
  }
}

export async function sessionGet(request, env = process.env) {
  const session = await readActiveMemberSession(cookieValue(request, 'prime_member'), env, Date.now());
  const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };
  if (!session) return Response.json({ signedIn: false }, { headers });
  return Response.json({
    signedIn: true,
    role: session.role,
    name: session.name,
    email: session.email,
  }, { headers });
}

export async function logoutPost(request, env = process.env) {
  const now = Date.now();
  const session = readMemberSession(cookieValue(request, 'prime_member'), env, now);
  if (session?.sid) await revokeMemberSession({ sid: session.sid, expiresAt: session.expiresAt, env, now });
  await appendVowAudit({
    directory: auditDirectory(env),
    action: 'vow.logout',
    actor: session?.email || '',
    role: session?.role || '',
    detail: { ip: clientAddress(request, env), sessionId: session?.sid || '' },
  });
  return new Response(null, {
    status: 303,
    headers: {
      location: publicUrl(request, '/sold/', env).href,
      'set-cookie': cookieHeader('', { maxAge: 0, secure: requestIsSecure(request, env) }),
    },
  });
}
