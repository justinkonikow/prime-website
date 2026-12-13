import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { agentByEmail } from './roster.mjs';
import { VowError } from './vow-client.mjs';
import { passwordAgeAcceptable, passwordMeetsVowPolicy, reviewerCredentials, SESSION_INACTIVITY_MS } from './vow-policy.mjs';
import { memberSessionRevoked } from './member-revocation.mjs';

export const FIXTURE_SESSION_SECRET = 'local-fixture-session-not-for-production';
export const MEMBER_SESSION_MS = SESSION_INACTIVITY_MS;
export const MEMBER_CITIES = [
  'London', 'St. Thomas', 'Sarnia', 'Grand Bend', 'Exeter', 'Lucan', 'Woodstock',
  'Chatham-Kent', 'Bayfield', 'Ilderton', 'Ailsa Craig', 'Strathroy', 'Lambton Shores', 'South Huron',
];

export function sessionSecret(env = process.env) {
  if (env.MEMBER_SESSION_SECRET) return env.MEMBER_SESSION_SECRET;
  if (env.TREB_VOW_TOKEN || env.SOLD_SEARCH_SOURCE === 'live') return null;
  return FIXTURE_SESSION_SECRET;
}

function sign(body, secret) {
  return createHmac('sha256', secret).update(body).digest('base64url');
}

export function signMemberSession(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return body + '.' + sign(body, secret);
}

export function readMemberSession(token, env = process.env, now = Date.now()) {
  const secret = sessionSecret(env);
  if (!token || !secret) return null;
  const text = String(token);
  const dot = text.lastIndexOf('.');
  if (dot <= 0) return null;
  const body = text.slice(0, dot);
  const signature = text.slice(dot + 1);
  const expected = sign(body, secret);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  let payload;
  try { payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); }
  catch { return null; }
  const allowed = (payload.role === 'agent' && payload.purpose === 'residential-consumer-service')
    || (payload.role === 'reviewer' && payload.purpose === 'compliance-review');
  if (!payload || !allowed) return null;
  if (!Number.isFinite(payload.expiresAt) || payload.expiresAt <= now) return null;
  if (!Number.isFinite(payload.lastActivityAt) || payload.lastActivityAt + SESSION_INACTIVITY_MS <= now) return null;
  if (!Array.isArray(payload.cities) || payload.cities.length === 0) return null;
  return payload;
}

export async function readActiveMemberSession(token, env = process.env, now = Date.now()) {
  const payload = readMemberSession(token, env, now);
  if (!payload) return null;
  if (await memberSessionRevoked({ sid: payload.sid, env, now })) return null;
  return payload;
}

export function touchMemberSession(token, env = process.env, now = Date.now()) {
  const payload = readMemberSession(token, env, now);
  if (!payload) return null;
  const next = { ...payload, lastActivityAt: now, expiresAt: now + SESSION_INACTIVITY_MS };
  const secret = sessionSecret(env);
  return { token: signMemberSession(next, secret), payload: next };
}

function sameSecret(left, right) {
  const a = createHash('sha256').update(String(left)).digest();
  const b = createHash('sha256').update(String(right)).digest();
  return timingSafeEqual(a, b);
}

function sessionPayload(identity, now) {
  return {
    ...identity,
    sid: randomBytes(9).toString('base64url'),
    cities: MEMBER_CITIES,
    lastActivityAt: now,
    expiresAt: now + SESSION_INACTIVITY_MS,
  };
}

export function liveFeedConfigured(env = process.env) {
  return env.SOLD_SEARCH_SOURCE === 'live' || Boolean(env.TREB_VOW_TOKEN);
}

function issueSession(identity, secret, now) {
  const payload = sessionPayload(identity, now);
  return { token: signMemberSession(payload, secret), payload };
}

function reviewerSignIn({ email, password, env, now, secret }) {
  const reviewer = reviewerCredentials(env);
  const address = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!reviewer || address !== reviewer.email.toLowerCase()) return null;
  const presented = typeof password === 'string' ? password : '';
  const matches = sameSecret(presented, reviewer.password);
  const current = passwordAgeAcceptable(env.PROPTX_REVIEWER_PASSWORD_ISSUED_AT, now);
  if (!matches || !current) throw new VowError(401, 'That email or password was not accepted.');
  return issueSession({
    email: reviewer.email, name: 'PropTx compliance reviewer', role: 'reviewer', purpose: 'compliance-review',
  }, secret, now);
}

export function loginMember({ email, password, env = process.env, now = Date.now() }) {
  const secret = sessionSecret(env);
  if (!secret) throw new VowError(503, 'Member sign-in is not configured on this server.');
  const reviewer = reviewerSignIn({ email, password, env, now, secret });
  if (reviewer) return reviewer;
  if (liveFeedConfigured(env))
    throw new VowError(503, 'Live member sign-in requires an individual member account.');
  const expected = env.MEMBER_DEMO_PASSWORD;
  if (typeof expected !== 'string' || !passwordMeetsVowPolicy(expected) || !passwordAgeAcceptable(env.MEMBER_PASSWORD_ISSUED_AT, now))
    throw new VowError(503, 'Member sign-in is not configured to the VOW password policy.');
  const agent = agentByEmail(email);
  if (!agent || !passwordMeetsVowPolicy(expected, agent.email) || typeof password !== 'string' || !sameSecret(password, expected))
    throw new VowError(401, 'That email or password was not accepted.');
  return issueSession({
    email: agent.email, name: agent.name, role: 'agent', purpose: 'residential-consumer-service',
  }, secret, now);
}

/**
 * @param {{ email?: string, password?: string, env?: Record<string, string | undefined>, now?: number, accounts?: { login: (email: string, password: string) => Promise<unknown> } | null }} [input]
 */
export async function authenticateMember({ email, password, env = process.env, now = Date.now(), accounts = null } = {}) {
  const secret = sessionSecret(env);
  if (!secret) throw new VowError(503, 'Member sign-in is not configured on this server.');
  const reviewer = reviewerSignIn({ email, password, env, now, secret });
  if (reviewer) return reviewer;
  if (accounts) {
    try {
      await accounts.login(email, password);
    } catch (error) {
      if (error?.status === 401) throw new VowError(401, 'That email or password was not accepted.');
      throw new VowError(503, 'Member sign-in is unavailable.');
    }
    const agent = agentByEmail(email);
    if (!agent) throw new VowError(401, 'That email or password was not accepted.');
    return issueSession({
      email: agent.email, name: agent.name, role: 'agent', purpose: 'residential-consumer-service',
    }, secret, now);
  }
  return loginMember({ email, password, env, now });
}
