import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createPostgresRecordStore, createRecordStore, POSTGRES_RECORD_SCHEMA } from '../lib/record-store.mjs';
import { probeLeadStorage } from '../lib/storage.mjs';

test('file record store round-trips a JSON record and probe still preserves neighbours', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-store-'));
  try {
    const store = createRecordStore({ driver: 'file', directory: root });
    await store.ensure();
    await store.writeAtomic('receipt.json', '{"ok":true}');
    assert.equal(await store.readText('receipt.json'), '{"ok":true}');
    assert.deepEqual(await store.list(), ['receipt.json']);
    assert.equal((await probeLeadStorage(root)).writable, true);
    assert.deepEqual(await fs.readdir(root), ['receipt.json']);
    await assert.rejects(store.copyExclusive('receipt.json', 'receipt.json'));
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('postgres record store does not connect without a database URL', async () => {
  let calls = 0;
  const store = createPostgresRecordStore({ databaseUrl: '', connect: () => { calls += 1; } });
  assert.match(POSTGRES_RECORD_SCHEMA, /prime_records/);
  assert.equal(store.connectionAttempted(), false);
  const probe = await store.probe();
  assert.equal(probe.writable, false);
  assert.equal(calls, 0);
  assert.equal(store.connectionAttempted(), false);
  await assert.rejects(store.list(), error => error.code === 'ENOTCONFIGURED');
  assert.equal(calls, 0);
});

test('postgres with a URL asks the injected connector and does not invent a network client', async () => {
  let seen = null;
  const store = createPostgresRecordStore({
    databaseUrl: 'postgres://local/prime',
    connect: url => { seen = url; return { query() { throw new Error('no query'); } }; },
  });
  const probe = await store.probe();
  assert.equal(seen, 'postgres://local/prime');
  assert.equal(probe.writable, false);
  assert.equal(store.connectionAttempted(), true);
});
