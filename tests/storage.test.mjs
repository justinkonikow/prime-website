import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { probeLeadStorage } from '../lib/storage.mjs';

test('storage readiness checks a new outbox and preserves existing records', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-storage-qa-'));
  const directory = path.join(root, 'outbox');
  try {
    assert.deepEqual(await probeLeadStorage(directory), { writable: true });
    const receipt = '{"synthetic":"preserve exactly"}\n';
    await fs.writeFile(path.join(directory, 'existing.json'), receipt);
    const probes = await Promise.all(Array.from({ length: 8 }, () => probeLeadStorage(directory)));
    assert(probes.every(p => p.writable));
    assert.deepEqual(await fs.readdir(directory), ['existing.json']);
    assert.equal(await fs.readFile(path.join(directory, 'existing.json'), 'utf8'), receipt);
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test('unusable outbox path reports unavailable without exposing a private path', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-storage-qa-'));
  const file = path.join(root, 'not-a-directory');
  try {
    await fs.writeFile(file, 'preserved');
    assert.deepEqual(await probeLeadStorage(path.join(file, 'outbox')), { writable: false, error: 'Inquiry storage is unavailable' });
    assert.equal(await fs.readFile(file, 'utf8'), 'preserved');
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});
