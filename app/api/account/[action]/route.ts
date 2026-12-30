import { NextResponse } from 'next/server';
import { AccountError } from '../../../../lib/vow-accounts.mjs';
import { VowError } from '../../../../lib/vow-client.mjs';
import { assertVowRateLimit } from '../../../../lib/vow-rate-limit.mjs';
import { clientAddress } from '../../../../lib/client-address.mjs';
import { requestIsSecure } from '../../../../lib/request-origin.mjs';
import {
  accountOriginAllowed, consumerAccounts, consumerCookie, consumerCookieHeader, consumerSignupBlock, recordConsumerAudit, sendMagicLink, sendReverifyNotice,
  VOW_PRIVACY_VERSION, VOW_TERMS_TEXT, VOW_TERMS_VERSION,
} from '../../../../lib/consumer-portal.mjs';

export const dynamic = 'force-dynamic';

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

function json(status: number, body: Record<string, unknown>, extra?: HeadersInit) {
  return new NextResponse(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
}

async function readBody(request: Request) {
  const text = await request.text();
  if (text.length > 12000) throw Object.assign(new Error('That request is too large.'), { status: 413 });
  const value = JSON.parse(text);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Object.assign(new Error('Invalid request.'), { status: 400 });
  return value as Record<string, unknown>;
}

function sameOrigin(request: Request) {
  return accountOriginAllowed(request.headers.get('origin') || '', request);
}

export async function GET(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (action === 'saved') {
    try {
      const saved = await consumerAccounts().savedHomes(consumerCookie(request));
      return json(200, { signedIn: true, homes: saved.homes });
    } catch {
      return json(401, { signedIn: false, homes: [] });
    }
  }
  if (action === 'searches') {
    try {
      const saved = await consumerAccounts().savedSearches(consumerCookie(request));
      return json(200, { signedIn: true, searches: saved.searches });
    } catch {
      return json(401, { signedIn: false, searches: [] });
    }
  }
  if (action !== 'session') return json(404, { error: 'Not found.' });
  try {
    const token = consumerCookie(request);
    const session = await consumerAccounts().resolveSession(token);
    if (session) {
      return json(200, {
        signedIn: true,
        soldAccess: session.permissions?.includes('vow:consumer:sold') === true,
        role: session.role,
        internal: session.role === 'prime_agent',
      });
    }
    const access = token ? await consumerAccounts().readAccess(token) : { revoked: false };
    return json(200, { signedIn: false, soldAccess: false, revoked: access.revoked === true });
  } catch {
    return json(200, { signedIn: false, soldAccess: false });
  }
}

export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  const supported = ['terms', 'register', 'verify', 'login', 'magic', 'logout', 'activity', 'saved', 'password'];
  if (!supported.includes(action)) return json(404, { error: 'Not found.' });
  if (action === 'activity' && !consumerCookie(request)) {
    return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } });
  }
  const ip = clientAddress(request);
  try {
    if (action !== 'logout' && action !== 'activity' && !sameOrigin(request)) return json(403, { error: 'Open this page on the PRIME website and retry.' });
    const accounts = consumerAccounts();
    if (action === 'terms') {
      assertVowRateLimit({ key: 'terms:' + ip, limit: 20, windowMs: 10 * 60 * 1000 });
      const viewed = await accounts.recordTermsView(VOW_TERMS_TEXT);
      return json(200, { text: VOW_TERMS_TEXT, version: VOW_TERMS_VERSION, privacyVersion: VOW_PRIVACY_VERSION, receipt: viewed.receipt });
    }
    if (action === 'register') {
      assertVowRateLimit({ key: 'register:' + ip, limit: 5, windowMs: 10 * 60 * 1000 });
      const input = await readBody(request);
      const signup = consumerSignupBlock(input.email);
      if (!signup.allowed) return json(signup.status || 403, { error: signup.error || 'This account cannot be created.' });
      await accounts.requestVerification({ ...input, portalServiceAcknowledged: true });
      return json(202, { accepted: true, role: signup.role });
    }
    if (action === 'verify') {
      const input = await readBody(request);
      const result = input.password
        ? await accounts.verify(input.token, input.password)
        : await accounts.completeVerification(input.token);
      void accounts.deliverVerifiedIntakes?.().catch(() => {});
      await recordConsumerAudit('vow.login', 'consumer', { ip, sessionId: 'verified' }).catch(() => {});
      return json(200, { verified: true }, { 'Set-Cookie': consumerCookieHeader(result.sessionToken, result.expiresAt, requestIsSecure(request)) });
    }
    if (action === 'login') {
      assertVowRateLimit({ key: 'login:' + ip, limit: 8, windowMs: 15 * 60 * 1000 });
      const input = await readBody(request);
      const result = await accounts.login(input.email, input.password);
      await recordConsumerAudit('vow.login', 'consumer', { ip }).catch(() => {});
      const session = await accounts.resolveSession(result.sessionToken);
      return json(200, { signedIn: true, role: session?.role || 'client', internal: session?.role === 'prime_agent' }, { 'Set-Cookie': consumerCookieHeader(result.sessionToken, result.expiresAt, requestIsSecure(request)) });
    }
    if (action === 'magic') {
      assertVowRateLimit({ key: 'magic:' + ip, limit: 5, windowMs: 10 * 60 * 1000 });
      const input = await readBody(request);
      if (input.token) {
        const result = await accounts.redeemMagicLink(input.token);
        await recordConsumerAudit('vow.login', 'magic', { ip }).catch(() => {});
        return json(200, { signedIn: true }, { 'Set-Cookie': consumerCookieHeader(result.sessionToken, result.expiresAt, requestIsSecure(request)) });
      }
      const pending = await accounts.requestMagicLink(input.email);
      if (pending.token) await sendMagicLink({ email: pending.email, token: pending.token });
      else if (pending.reverify) await sendReverifyNotice({ email: pending.email });
      return json(202, { accepted: true });
    }
    if (action === 'logout') {
      await accounts.logout(consumerCookie(request));
      return json(200, { signedOut: true }, { 'Set-Cookie': consumerCookieHeader('', Date.now(), requestIsSecure(request)) });
    }
    if (action === 'activity') {
      const session = await accounts.resolveSession(consumerCookie(request));
      if (!session) return json(401, { signedIn: false });
      return json(200, { signedIn: true });
    }
    if (action === 'password') {
      assertVowRateLimit({ key: 'password:' + ip, limit: 5, windowMs: 10 * 60 * 1000 });
      const input = await readBody(request);
      await accounts.setPassword(consumerCookie(request), input.password);
      return json(200, { saved: true });
    }
    const input = await readBody(request);
    const token = consumerCookie(request);
    if (input.listingKey) return json(200, await accounts.saveHome(token, String(input.listingKey), input.remove === true));
    const saved = await accounts.saveSearch(token, input);
    return json(200, saved);
  } catch (error) {
    const status = error instanceof AccountError || error instanceof VowError ? error.status : 400;
    const safe = status === 429 || status === 401 || status === 403 || status === 400 || status === 413;
    return json(safe ? status : 503, { error: safe && error instanceof Error ? error.message : 'Account service is unavailable. Please retry.' });
  }
}
