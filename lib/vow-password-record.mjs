import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const RETAIN_MS = 180 * 86400000;

export class PasswordRecordError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function passwordRecordKey(env = process.env) {
  const raw = String(env.VOW_PASSWORD_RECORD_KEY || '');
  if (!raw) return null;
  const key = Buffer.from(raw, 'base64');
  if (key.length !== 32) throw new PasswordRecordError(503, 'Password records are unavailable.');
  return key;
}

function seal(password, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(String(password), 'utf8'), cipher.final()]);
  return {
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  };
}

function open(record, key) {
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(record.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(record.tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(record.ciphertext, 'base64')), decipher.final()]).toString('utf8');
}

function fileFor(directory) {
  return path.join(path.resolve(directory), 'password-records.json');
}

function logFile(directory) {
  return path.join(path.resolve(directory), 'password-access.jsonl');
}

async function readRecords(directory) {
  try {
    const parsed = JSON.parse(await fs.readFile(fileFor(directory), 'utf8'));
    return Array.isArray(parsed.records) ? parsed.records : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function writeRecords(directory, records) {
  const file = fileFor(directory);
  await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  await fs.writeFile(file, JSON.stringify({ records }), { mode: 0o600 });
  await fs.chmod(file, 0o600);
}

export async function saveSealedPassword({ directory, key, required = false, email, accountId = '', password, createdAt, expiresAt }) {
  const decoded = key ? passwordRecordKey({ VOW_PASSWORD_RECORD_KEY: key }) : null;
  if (!decoded) {
    if (required) throw new PasswordRecordError(503, 'Password records are unavailable.');
    return null;
  }
  const records = (await readRecords(directory)).filter(item => item.retainUntil > createdAt);
  for (const item of records) {
    if (item.email === email) item.current = false;
  }
  const id = randomUUID();
  records.push({
    id,
    email,
    accountId,
    ...seal(password, decoded),
    createdAt,
    expiresAt,
    retainUntil: expiresAt + RETAIN_MS,
    current: true,
  });
  await writeRecords(directory, records);
  return id;
}

export async function attachPasswordRecord({ directory, id, accountId }) {
  if (!id) return;
  const records = await readRecords(directory);
  const item = records.find(record => record.id === id);
  if (item) item.accountId = accountId;
  await writeRecords(directory, records);
}

async function appendAccess(directory, event) {
  const file = logFile(directory);
  await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  await fs.appendFile(file, JSON.stringify(event) + '\n', { mode: 0o600 });
  await fs.chmod(file, 0o600);
}

export async function exportPasswordAudit({ directory, key, actor, now = Date.now() }) {
  const decoded = passwordRecordKey({ VOW_PASSWORD_RECORD_KEY: key });
  if (!decoded) throw new PasswordRecordError(503, 'Password records are unavailable.');
  await appendAccess(directory, { at: new Date(now).toISOString(), actor, action: 'export' });
  const records = (await readRecords(directory)).filter(item => item.retainUntil > now);
  const lines = ['PropTx password audit', 'Generated: ' + new Date(now).toISOString(), ''];
  for (const record of records) {
    lines.push('Email: ' + record.email);
    lines.push('Username: ' + record.email);
    lines.push('Current: ' + (record.current === true ? 'yes' : 'no'));
    lines.push('Expires: ' + new Date(record.expiresAt).toISOString());
    lines.push('Retain until: ' + new Date(record.retainUntil).toISOString());
    lines.push('Password: ' + open(record, decoded));
    lines.push('');
  }
  if (!records.length) lines.push('No password records in the retention window.');
  return lines.join('\n');
}

export async function readPasswordAccessLog(directory) {
  try {
    const text = await fs.readFile(logFile(directory), 'utf8');
    return text.split('\n').filter(Boolean).map(line => JSON.parse(line));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}
