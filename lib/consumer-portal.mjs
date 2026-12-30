import path from 'node:path';
import { createVowAccounts } from './vow-accounts.mjs';
import { createVerificationSender } from './vow-http.mjs';
import { createMailTransport } from './mail-transport.mjs';
import { createPortalIntake } from './portal-intake.mjs';
import { VOW_PRIVACY_VERSION, VOW_TERMS_DIGEST, VOW_TERMS_TEXT, VOW_TERMS_VERSION } from './vow-terms.mjs';
import { durableChild } from './durable-root.mjs';
import { appendVowAudit, auditDirectory } from './vow-audit.mjs';
import { primeTeamEmail, vowSignupDecision } from './vow-access.mjs';

const COOKIE = 'prime_consumer';

export function consumerDirectory(env = process.env) {
  if (env.CONSUMER_DIRECTORY) return path.resolve(env.CONSUMER_DIRECTORY);
  const durable = durableChild('consumers', env);
  if (durable) return durable;
  if (env.MEMBER_DIRECTORY) return path.join(path.dirname(path.resolve(env.MEMBER_DIRECTORY)), 'consumers');
  return path.join(process.cwd(), 'data', 'consumers');
}

export function consumerEmailAllowed(email, env = process.env) {
  const value = String(email || '').trim().toLowerCase();
  if (!value) return false;
  return vowSignupDecision(value, env).allowed;
}

export function consumerSignupBlock(email, env = process.env) {
  return vowSignupDecision(email, env);
}

export function consumerSoldEnabled(env = process.env) {
  return Boolean(env.TREB_VOW_TOKEN) && (env.VOW_CONSUMER_DISPLAY_APPROVED === '1' || env.VOW_MEMBER_DISPLAY_APPROVED === '1');
}

export function siteOrigin(env = process.env) {
  const value = env.SITE_ORIGIN || env.PUBLIC_ORIGIN || 'https://prototype.primebrokerage.ca';
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('An HTTPS site origin is required');
  return url.origin;
}

export function accountOriginAllowed(origin, request, env = process.env) {
  if (!origin || typeof origin !== 'string') return false;
  const allowed = new Set();
  try { allowed.add(siteOrigin(env)); } catch { /* a bad configured origin does not block the host that served the page */ }
  const proto = String(request.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  const host = String(request.headers.get('x-forwarded-host') || request.headers.get('host') || '').split(',')[0].trim();
  const hostname = host.split(':')[0];
  const local = hostname === 'localhost' || hostname === '127.0.0.1';
  if (host && hostname !== '0.0.0.0' && (proto === 'https' || (proto === 'http' && local))) allowed.add(proto + '://' + host);
  return allowed.has(origin);
}

let singleton = null;

export function consumerAccounts(env = process.env) {
  if (singleton) return singleton;
  const origin = siteOrigin(env);
  singleton = createVowAccounts({
    directory: consumerDirectory(env),
    termsVersion: VOW_TERMS_VERSION,
    privacyVersion: VOW_PRIVACY_VERSION,
    termsDigest: VOW_TERMS_DIGEST,
    consumerAccessApproved: consumerSoldEnabled(env),
    passwordRecordKey: env.VOW_PASSWORD_RECORD_KEY || '',
    requirePasswordRecord: true,
    env,
    deliverVerifiedAccount: async (job, options) => {
      if (primeTeamEmail(job?.email)) return { delivered: false, skipped: 'prime_agent' };
      return createPortalIntake({ env })(job, options);
    },
    sendVerification: async message => {
      const sender = createVerificationSender({ env, origin });
      await sender(message);
    },
  });
  return singleton;
}

export function resetConsumerAccounts() {
  singleton = null;
}

export async function sendReverifyNotice({ email, env = process.env }) {
  const origin = siteOrigin(env);
  const sender = env.MAIL_FROM || '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender)) throw new Error('A valid sender is required');
  const mailer = createMailTransport(env);
  await mailer.sendMail({
    from: sender,
    to: email,
    subject: 'Confirm your PRIME account again',
    text: 'Your confirmation is older than 90 days, so this email is not a sign-in link. Open the account page, read the terms, and accept them again. The form then sends a new verification link.\n\n' + origin + '/account/\n\nThis message does not subscribe you to marketing.\n\nPRIME Real Estate\ninfo@primebrokerage.ca | 519-473-9992',
  });
}

export async function sendMagicLink({ email, token, env = process.env }) {
  const origin = siteOrigin(env);
  const sender = env.MAIL_FROM || '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender)) throw new Error('A valid sender is required');
  const mailer = createMailTransport(env);
  const link = origin + '/account/#magic=' + encodeURIComponent(token);
  await mailer.sendMail({
    from: sender,
    to: email,
    subject: 'Your PRIME sign-in link',
    text: 'Open this link to sign in. It expires in 30 minutes. If you did not request it, ignore this email.\n\n' + link + '\n\nThis message does not subscribe you to marketing.\n\nPRIME Real Estate\ninfo@primebrokerage.ca | 519-473-9992',
  });
}

export function consumerCookie(request) {
  const header = request.headers.get('cookie') || '';
  const values = header.split(';').map(part => part.trim()).filter(part => part.startsWith(COOKIE + '='));
  return values.length === 1 ? decodeURIComponent(values[0].slice(COOKIE.length + 1)) : '';
}

export function consumerCookieHeader(token, expiresAt, secure) {
  const age = Math.max(0, Math.floor((Number(expiresAt) - Date.now()) / 1000));
  return COOKIE + '=' + encodeURIComponent(token) + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + age + (secure ? '; Secure' : '');
}

export async function recordConsumerAudit(action, actor, detail) {
  await appendVowAudit({ directory: auditDirectory(), action, actor, role: 'client', detail });
}

export { VOW_TERMS_TEXT, VOW_TERMS_VERSION, VOW_PRIVACY_VERSION };
