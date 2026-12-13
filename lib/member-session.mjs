import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { agentByEmail } from './roster.mjs';
import { VowError } from './vow-client.mjs';
import { passwordAgeAcceptable, passwordMeetsVowPolicy, reviewerCredentials, SESSION_INACTIVITY_MS } from './vow-policy.mjs';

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
    cities: MEMBER_CITIES,
    lastActivityAt: now,
    expiresAt: now + SESSION_INACTIVITY_MS,
  };
}

export function loginMember({ email, password, env = process.env, now = Date.now() }) {
  if (env.SOLD_SEARCH_SOURCE === 'live' || env.TREB_VOW_TOKEN)
    throw new VowError(503, 'Live member sign-in is not part of this preview.');
  const secret = sessionSecret(env);
  if (!secret) throw new VowError(503, 'Member sign-in is not configured on this server.');
  const reviewer = reviewerCredentials(env);
  const address = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (reviewer && address === reviewer.email.toLowerCase()) {
    if (!passwordAgeAcceptable(env.PROPTX_REVIEWER_PASSWORD_ISSUED_AT, now) || !sameSecret(password, reviewer.password))
      throw new VowError(401, 'That email or password was not accepted.');
    const payload = sessionPayload({
      email: reviewer.email, name: 'PropTx compliance reviewer', role: 'reviewer', purpose: 'compliance-review',
    }, now);
    return { token: signMemberSession(payload, secret), payload };
  }
  const expected = env.MEMBER_DEMO_PASSWORD;
  if (typeof expected !== 'string' || !passwordMeetsVowPolicy(expected) || !passwordAgeAcceptable(env.MEMBER_PASSWORD_ISSUED_AT, now))
    throw new VowError(503, 'Member sign-in is not configured to the VOW password policy.');
  const agent = agentByEmail(email);
  if (!agent || !passwordMeetsVowPolicy(expected, agent.email) || typeof password !== 'string' || !sameSecret(password, expected))
    throw new VowError(401, 'That email or password was not accepted.');
  const payload = sessionPayload({
    email: agent.email, name: agent.name, role: 'agent', purpose: 'residential-consumer-service',
  }, now);
  return { token: signMemberSession(payload, secret), payload };
}
