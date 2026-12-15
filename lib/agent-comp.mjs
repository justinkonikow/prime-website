import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { BOARD_CATALOG } from './board-catalog.mjs';
import { createMailTransport } from './mail-transport.mjs';
import { sessionSecret, signMemberSession } from './member-session.mjs';
import {
  INQUIRY_CAP, UI_PAGE_SIZE, classifySoldRow, parseMemberSoldQuery, walkSoldFeed, formatCad, soldFeedForEnv,
} from './sold-search.mjs';
import { VowError } from './vow-client.mjs';
import { assertFeedFresh } from './vow-policy.mjs';

export const AGENT_COMP_COOKIE = 'prime_agent_comp';
export const AGENT_COMP_BOARD = 'trreb_vow';
export const COMP_LIST_CAP = 24;
export const LINK_MS = 30 * 60 * 1000;
export const LOG_RETENTION_MS = 365 * 24 * 60 * 60 * 1000;
const WORK_EMAIL = /^[a-z0-9._%+-]+@primebrokerage\.ca$/i;

export function normalizeWorkEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  return WORK_EMAIL.test(email) ? email : '';
}

export function agentAdminEmails(env = process.env) {
  return String(env.AGENT_COMP_ADMINS || '')
    .split(',')
    .map(item => normalizeWorkEmail(item))
    .filter(Boolean);
}

function compDir(env = process.env) {
  return env.AGENT_COMP_DIR || path.join('data', 'agent-comp');
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

async function writeJson(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  await fs.writeFile(file, JSON.stringify(value), { mode: 0o600 });
  await fs.chmod(file, 0o600);
}

function allowlistFile(env) {
  return path.join(compDir(env), 'allowlist.json');
}

export async function readAllowlist(env = process.env) {
  const stored = await readJson(allowlistFile(env), { people: [] });
  const people = Array.isArray(stored.people) ? stored.people : [];
  return people
    .map(person => ({
      email: normalizeWorkEmail(person && person.email),
      licensed: person && person.licensed === true,
      addedAt: typeof person.addedAt === 'string' ? person.addedAt : '',
    }))
    .filter(person => person.email);
}

export async function findAgent(email, env = process.env) {
  const normalized = normalizeWorkEmail(email);
  if (!normalized) return null;
  if (agentAdminEmails(env).includes(normalized)) {
    return { email: normalized, licensed: true, admin: true, source: 'env' };
  }
  const person = (await readAllowlist(env)).find(item => item.email === normalized);
  if (!person) return null;
  return { ...person, admin: false, source: 'file' };
}

export async function saveAllowlistPerson({ actor, email, licensed, env = process.env, now = new Date() }) {
  assertAgentAdmin(actor);
  const normalized = normalizeWorkEmail(email);
  if (!normalized) throw new VowError(400, 'Use a primebrokerage.ca work email.');
  const people = await readAllowlist(env);
  const next = people.filter(person => person.email !== normalized);
  next.push({ email: normalized, licensed: licensed === true, addedAt: now.toISOString() });
  next.sort((a, b) => a.email.localeCompare(b.email));
  await writeJson(allowlistFile(env), { people: next });
  return next.find(person => person.email === normalized);
}

export async function removeAllowlistPerson({ actor, email, env = process.env }) {
  assertAgentAdmin(actor);
  const normalized = normalizeWorkEmail(email);
  if (!normalized) throw new VowError(400, 'Use a primebrokerage.ca work email.');
  const people = (await readAllowlist(env)).filter(person => person.email !== normalized);
  await writeJson(allowlistFile(env), { people });
  return people;
}

function assertAgentAdmin(actor) {
  if (!actor || actor.purpose !== 'agent-comp' || actor.admin !== true || actor.licensed !== true)
    throw new VowError(403, 'Only a licensed agent administrator can change the list.');
}

export function assertLicensedAgent(session, now = Date.now()) {
  const email = normalizeWorkEmail(session && session.email);
  const fresh = session && Number.isFinite(session.lastActivityAt) && session.lastActivityAt + 60 * 60 * 1000 > now;
  if (!session || session.purpose !== 'agent-comp' || session.licensed !== true || session.board !== AGENT_COMP_BOARD || !email || !fresh)
    throw new VowError(401, 'Please sign in as a licensed PRIME agent.');
  if (!Number.isFinite(session.expiresAt) || session.expiresAt <= now)
    throw new VowError(401, 'Please sign in as a licensed PRIME agent.');
  return { ...session, email };
}

function agentSecret(env) {
  return sessionSecret(env) || (env.AGENT_COMP_SECRET ? env.AGENT_COMP_SECRET : null);
}

export function signAgentSession(person, env, now = Date.now()) {
  const secret = agentSecret(env);
  if (!secret) throw new VowError(503, 'Agent sign-in is unavailable.');
  const payload = {
    purpose: 'agent-comp',
    board: AGENT_COMP_BOARD,
    licensed: true,
    admin: person.admin === true,
    email: person.email,
    sid: randomBytes(9).toString('base64url'),
    lastActivityAt: now,
    expiresAt: now + 60 * 60 * 1000,
  };
  return { token: signMemberSession(payload, secret), payload };
}

export function readAgentCompSession(token, env = process.env, now = Date.now()) {
  const secret = agentSecret(env);
  if (!token || !secret) return null;
  const text = String(token);
  const dot = text.lastIndexOf('.');
  if (dot <= 0) return null;
  const body = text.slice(0, dot);
  const signature = text.slice(dot + 1);
  const expected = createHmac('sha256', secret).update(body).digest('base64url');
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  let payload;
  try { payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); }
  catch { return null; }
  try { return assertLicensedAgent(payload, now); }
  catch { return null; }
}

function linksFile(env) {
  return path.join(compDir(env), 'links.json');
}

function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

async function sendAgentMail({ email, url, env, mailer }) {
  if (mailer) {
    await mailer({ to: email, url });
    return;
  }
  const sender = env.MAIL_FROM || '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender)) throw new VowError(503, 'The sign-in email could not be sent.');
  const transport = createMailTransport(env);
  await transport.sendMail({
    from: sender,
    to: email,
    subject: 'Your PRIME agent sign-in link',
    text: 'Open this link to search residential sold comps. It expires in 30 minutes. If you did not request it, ignore this email.\n\n' + url + '\n\nPRIME Real Estate\ninfo@primebrokerage.ca | 519 473 9992',
  });
}

export async function requestAgentLink({ email, env = process.env, origin, now = Date.now(), mailer = null }) {
  const person = await findAgent(email, env);
  if (!person || person.licensed !== true) throw new VowError(403, 'This work email is not on the licensed agent list.');
  const token = randomBytes(32).toString('base64url');
  const links = await readJson(linksFile(env), { links: [] });
  const open = (Array.isArray(links.links) ? links.links : []).filter(item => item && item.expiresAt > now);
  open.push({ hash: hashToken(token), email: person.email, expiresAt: now + LINK_MS });
  await writeJson(linksFile(env), { links: open });
  const url = String(origin || '').replace(/\/$/, '') + '/api/agent-comp/verify?token=' + encodeURIComponent(token);
  await sendAgentMail({ email: person.email, url, env, mailer });
  return { ok: true };
}

export async function redeemAgentLink({ token, env = process.env, now = Date.now() }) {
  const hash = hashToken(token || '');
  const stored = await readJson(linksFile(env), { links: [] });
  const links = Array.isArray(stored.links) ? stored.links : [];
  const match = links.find(item => item && item.hash === hash && item.expiresAt > now);
  if (!match) throw new VowError(401, 'This sign-in link is not valid.');
  await writeJson(linksFile(env), { links: links.filter(item => item.hash !== hash) });
  const person = await findAgent(match.email, env);
  if (!person || person.licensed !== true) throw new VowError(403, 'This work email is not on the licensed agent list.');
  return signAgentSession(person, env, now);
}

function logFile(env) {
  return path.join(compDir(env), 'access.jsonl');
}

export function agentQueryLog(input = {}) {
  return {
    city: String(input.city || '').slice(0, 100),
    propertyType: String(input.propertyType || '').slice(0, 80),
    minBeds: String(input.minBeds || ''),
    minBaths: String(input.minBaths || ''),
    maxBaths: String(input.maxBaths || ''),
    preset: String(input.preset || ''),
    soldFrom: String(input.soldFrom || '').slice(0, 10),
    soldTo: String(input.soldTo || '').slice(0, 10),
    minPrice: String(input.minPrice || ''),
    maxPrice: String(input.maxPrice || ''),
  };
}

export async function appendAgentLog({ env = process.env, who, action, query, viewId = '', now = Date.now() }) {
  const email = normalizeWorkEmail(who);
  if (!email) throw new VowError(400, 'A work email is required.');
  if (action !== 'search' && action !== 'view') throw new VowError(400, 'Choose a log action.');
  const file = logFile(env);
  await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const prior = await readAgentLog(env);
  const kept = prior.filter(item => Number.isFinite(Date.parse(item.at)) && Date.parse(item.at) >= now - LOG_RETENTION_MS);
  const event = {
    at: new Date(now).toISOString(),
    who: email,
    action,
    query: agentQueryLog(query),
    viewId: action === 'view' ? String(viewId || '').slice(0, 80) : '',
  };
  const lines = [...kept, event].map(item => JSON.stringify(item)).join('\n') + '\n';
  await fs.writeFile(file, lines, { mode: 0o600 });
  await fs.chmod(file, 0o600);
  return event;
}

export async function readAgentLog(env = process.env) {
  try {
    const text = await fs.readFile(logFile(env), 'utf8');
    return text.split('\n').filter(Boolean).map(line => JSON.parse(line));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export async function agentLogForAdmin(actor, env = process.env) {
  assertAgentAdmin(actor);
  return readAgentLog(env);
}

const BLOCKED_TYPE = /commercial|farm|land|agricultural/i;

export async function searchAgentComps(input, { session, now = Date.now(), fetchPage, today, refreshedAt } = {}) {
  assertLicensedAgent(session, now);
  if (BLOCKED_TYPE.test(String(input && input.propertyType || '')))
    throw new VowError(400, 'This search is residential only.');
  const parsed = parseMemberSoldQuery(input, { today });
  if (refreshedAt !== undefined) assertFeedFresh(refreshedAt, now);
  if (typeof fetchPage !== 'function') throw new VowError(503, 'Sold search is unavailable.');
  const stamps = [];
  const walked = await walkSoldFeed(async page => {
    const result = await fetchPage({ ...page, city: parsed.city, filters: parsed.filters, now });
    if (!result || !Number.isFinite(result.fetchedAt)) throw new VowError(503, 'Sold data is older than 24 hours and is not shown.');
    assertFeedFresh(result.fetchedAt, now);
    stamps.push(result.fetchedAt);
    return result;
  }, { ceiling: INQUIRY_CAP });
  const displayable = [];
  for (const row of walked.rows) {
    const result = classifySoldRow(row, parsed.city, parsed.filters, { minBaths: parsed.minBaths, maxBaths: parsed.maxBaths });
    if (result.keep) displayable.push(result.listing);
  }
  displayable.sort((a, b) => String(b.soldDate || '').localeCompare(String(a.soldDate || '')) || String(a.id).localeCompare(String(b.id)));
  const start = (parsed.page - 1) * UI_PAGE_SIZE;
  return {
    board: AGENT_COMP_BOARD,
    disclaimer: BOARD_CATALOG.trreb_vow.disclaimer,
    city: parsed.city,
    filters: parsed.filters,
    listings: displayable.slice(start, start + UI_PAGE_SIZE),
    displayable,
    displayableCount: displayable.length,
    capped: walked.truncated,
    inquiryCap: INQUIRY_CAP,
    refreshedAt: Math.min(...stamps),
  };
}

export async function agentCompResult(query, session, env = process.env) {
  const feed = soldFeedForEnv(env);
  const result = await searchAgentComps(query, {
    session,
    now: Date.now(),
    fetchPage: feed.fetchPage,
    today: feed.today,
  });
  return { mode: feed.mode, result };
}

function compsFile(env) {
  return path.join(compDir(env), 'comps.json');
}

export async function saveCompSelection({ session, ids, listings, env = process.env, now = Date.now() }) {
  const agent = assertLicensedAgent(session, now);
  const wanted = [...new Set((Array.isArray(ids) ? ids : []).map(id => String(id)))].slice(0, COMP_LIST_CAP);
  const byId = new Map((listings || []).map(item => [item.id, item]));
  const chosen = [];
  for (const id of wanted) {
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) continue;
    const listing = byId.get(id);
    if (!listing) continue;
    chosen.push({
      id: listing.id,
      address: listing.address || null,
      city: listing.city || null,
      soldPrice: listing.soldPrice ?? null,
      soldDate: listing.soldDate || null,
      beds: listing.beds ?? null,
      baths: listing.baths ?? null,
      propertyType: listing.propertyType || null,
      listOfficeName: listing.listOfficeName || null,
    });
  }
  const stored = await readJson(compsFile(env), { lists: {} });
  const lists = stored.lists && typeof stored.lists === 'object' ? stored.lists : {};
  lists[agent.email] = { at: new Date(now).toISOString(), items: chosen };
  await writeJson(compsFile(env), { lists });
  return chosen;
}

export async function readCompSelection(session, env = process.env, now = Date.now()) {
  const agent = assertLicensedAgent(session, now);
  const stored = await readJson(compsFile(env), { lists: {} });
  const list = stored.lists && stored.lists[agent.email];
  return list && Array.isArray(list.items) ? list.items : [];
}

function pdfEscape(value) {
  return String(value == null ? '' : value).replace(/[^\x20-\x7E]/g, ' ').replace(/[\\()]/g, char => '\\' + char);
}

export function compsPdf(listings, { disclaimer = BOARD_CATALOG.trreb_vow.disclaimer } = {}) {
  const lines = [
    'PRIME residential sold comps',
    disclaimer,
    'Listing information is courtesy of the listing brokerage.',
  ];
  for (const listing of listings || []) {
    lines.push([
      listing.address || 'Address withheld',
      listing.city || '',
      formatCad(listing.soldPrice),
      listing.soldDate || '',
      listing.propertyType || '',
      listing.beds == null ? '' : listing.beds + ' bd',
      listing.baths == null ? '' : listing.baths + ' ba',
      'Listing brokerage: ' + (listing.listOfficeName || ''),
    ].filter(Boolean).join(' | '));
  }
  if (!listings || !listings.length) lines.push('No comps selected.');
  const commands = ['BT', '/F1 10 Tf', '50 760 Td', '14 TL'];
  for (const line of lines.slice(0, 48)) commands.push('(' + pdfEscape(line) + ') Tj', 'T*');
  commands.push('ET');
  const stream = commands.join('\n');
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n',
    '4 0 obj << /Length ' + stream.length + ' >> stream\n' + stream + '\nendstream\nendobj\n',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const object of objects) {
    offsets.push(pdf.length);
    pdf += object;
  }
  const xref = pdf.length;
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  for (let index = 1; index <= 5; index += 1) pdf += String(offsets[index]).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer << /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return pdf;
}
