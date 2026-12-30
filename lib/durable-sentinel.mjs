import fs from 'node:fs/promises';
import path from 'node:path';
import { durableRoot } from './durable-root.mjs';

export const SENTINEL_MARKER = 'prime-compliance-sentinel-v1';

function sentinelFile(root) {
  return path.join(root, 'sentinel.json');
}

export async function readSentinel(root) {
  try {
    const parsed = JSON.parse(await fs.readFile(sentinelFile(root), 'utf8'));
    if (parsed && parsed.marker === SENTINEL_MARKER && Number.isFinite(Date.parse(parsed.writtenAt))) return parsed;
    return null;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export async function readOrCreateSentinel(root, now = Date.now()) {
  const existing = await readSentinel(root);
  if (existing) return existing;
  await fs.mkdir(root, { recursive: true, mode: 0o700 });
  const record = { marker: SENTINEL_MARKER, writtenAt: new Date(now).toISOString() };
  await fs.writeFile(sentinelFile(root), JSON.stringify(record) + '\n', { mode: 0o600 });
  await fs.chmod(sentinelFile(root), 0o600);
  return record;
}

export function sentinelPredatesBoot(record, bootTime = Date.now() - process.uptime() * 1000) {
  const written = Date.parse(record && record.writtenAt);
  return Boolean(record && record.marker === SENTINEL_MARKER && Number.isFinite(written) && written + 2000 < bootTime);
}

export async function ensureDurableSentinel(env = process.env) {
  const root = durableRoot(env);
  if (!root) return null;
  try { return await readOrCreateSentinel(root); }
  catch { return null; }
}

export async function durableVerdict(env = process.env) {
  const root = durableRoot(env);
  if (!root) return 'FAIL';
  try {
    let record = await readSentinel(root);
    if (!record) {
      await readOrCreateSentinel(root);
      return 'FAIL';
    }
    return sentinelPredatesBoot(record) ? 'PASS' : 'FAIL';
  } catch {
    return 'FAIL';
  }
}
