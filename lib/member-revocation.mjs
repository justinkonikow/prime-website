import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const memory = new Map();
const chains = new Map();

function revocationDirectory(env = process.env) {
  const raw = env.MEMBER_DIRECTORY || env.VOW_AUDIT_DIRECTORY || '';
  if (typeof raw !== 'string' || !path.isAbsolute(raw)) return '';
  const resolved = path.resolve(raw);
  const root = path.resolve(process.cwd());
  if (resolved === root || resolved.startsWith(root + path.sep)) return '';
  return resolved;
}

function prune(sessions, now) {
  for (const [sid, expiresAt] of Object.entries(sessions)) {
    if (!Number.isFinite(expiresAt) || expiresAt <= now) delete sessions[sid];
  }
}

async function readSessions(directory, now) {
  try {
    const parsed = JSON.parse(await fs.readFile(path.join(directory, 'revoked-sessions.json'), 'utf8'));
    const sessions = parsed && typeof parsed.sessions === 'object' && parsed.sessions ? parsed.sessions : {};
    prune(sessions, now);
    return sessions;
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

async function writeSessions(directory, now, mutate) {
  const filename = path.join(directory, 'revoked-sessions.json');
  const previous = chains.get(filename) || Promise.resolve();
  const operation = previous.catch(() => {}).then(async () => {
    await fs.mkdir(directory, { recursive: true, mode: 0o700 });
    const sessions = await readSessions(directory, now);
    mutate(sessions);
    prune(sessions, now);
    const temporary = filename + '.' + randomUUID() + '.tmp';
    await fs.writeFile(temporary, JSON.stringify({ version: 1, sessions }) + '\n', { mode: 0o600 });
    await fs.rename(temporary, filename);
  });
  chains.set(filename, operation);
  try {
    await operation;
  } finally {
    if (chains.get(filename) === operation) chains.delete(filename);
  }
}

export async function revokeMemberSession({ sid, expiresAt, env = process.env, now = Date.now() } = {}) {
  if (typeof sid !== 'string' || !sid || sid.length > 80 || !Number.isFinite(expiresAt)) return false;
  const directory = revocationDirectory(env);
  if (!directory) {
    memory.set(sid, expiresAt);
    for (const [key, expiry] of memory) if (!(expiry > now)) memory.delete(key);
    return true;
  }
  await writeSessions(directory, now, sessions => { sessions[sid] = expiresAt; });
  return true;
}

export async function memberSessionRevoked({ sid, env = process.env, now = Date.now() } = {}) {
  if (typeof sid !== 'string' || !sid) return false;
  const directory = revocationDirectory(env);
  if (!directory) {
    const expiresAt = memory.get(sid);
    if (!(expiresAt > now)) {
      memory.delete(sid);
      return false;
    }
    return true;
  }
  const sessions = await readSessions(directory, now);
  return sessions[sid] > now;
}
