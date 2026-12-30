import fs from 'node:fs/promises';
import path from 'node:path';
import { durableChild } from './durable-root.mjs';

const SECRET = /password|token|secret|authorization/i;

export function auditDirectory(env = process.env) {
  if (env.VOW_AUDIT_DIRECTORY) return env.VOW_AUDIT_DIRECTORY;
  return durableChild('vow-audit', env);
}

export function sanitizeAuditDetail(detail = {}) {
  const clean = {};
  for (const [key, value] of Object.entries(detail || {})) {
    if (SECRET.test(key)) continue;
    if (value == null || ['string', 'number', 'boolean'].includes(typeof value)) clean[key] = value;
  }
  return clean;
}

export async function appendVowAudit({ directory, action, actor = '', role = '', at = new Date().toISOString(), detail = {} }) {
  if (!directory) return null;
  if (!/^[a-z0-9._-]+$/.test(action)) throw new Error('Invalid audit action.');
  await fs.mkdir(directory, { recursive: true });
  const event = { at, action, actor, role, detail: sanitizeAuditDetail(detail) };
  const file = path.join(directory, 'events.jsonl');
  await fs.appendFile(file, JSON.stringify(event) + '\n', { mode: 0o600 });
  return event;
}

export async function readVowAudit(directory) {
  try {
    const text = await fs.readFile(path.join(directory, 'events.jsonl'), 'utf8');
    return text.split('\n').filter(Boolean).map(line => JSON.parse(line));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}
