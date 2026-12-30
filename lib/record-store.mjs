import fs from 'node:fs/promises';
import path from 'node:path';
import { constants } from 'node:fs';
import { randomUUID } from 'node:crypto';

// File records stay the default. Postgres implements the same operations and
// refuses to open a connection until DATABASE_URL and a connect function exist.
export class RecordStoreError extends Error {
  constructor(message, code = 'ERECORDSTORE') {
    super(message);
    this.name = 'RecordStoreError';
    this.code = code;
  }
}

export const POSTGRES_RECORD_SCHEMA = `
CREATE TABLE IF NOT EXISTS prime_records (
  store_name text NOT NULL,
  record_name text NOT NULL,
  body bytea NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (store_name, record_name)
);
`.trim();

export function createRecordStore(options = {}) {
  const driver = options.driver || process.env.RECORD_STORE_DRIVER || 'file';
  if (driver === 'file') return createFileRecordStore(options);
  if (driver === 'postgres') return createPostgresRecordStore(options);
  throw new RecordStoreError('Unknown record store driver.', 'EUNKNOWN_DRIVER');
}

export function createFileRecordStore({ directory } = {}) {
  const root = directory || process.env.LEAD_DIRECTORY || 'data/leads';
  return {
    driver: 'file',
    directory: root,
    file(name) {
      if (typeof name !== 'string' || !name || name.includes('\0') || name.includes('/') || name.includes('\\') || name === '.' || name === '..')
        throw new RecordStoreError('Invalid record name.', 'EINVALIDNAME');
      return path.join(root, name);
    },
    async ensure() {
      await fs.mkdir(root, { recursive: true, mode: 0o700 });
    },
    async read(name) {
      return fs.readFile(this.file(name));
    },
    async readText(name) {
      return fs.readFile(this.file(name), 'utf8');
    },
    async writeAtomic(name, contents) {
      const file = this.file(name);
      const temporary = file + '.' + randomUUID() + '.tmp';
      await fs.writeFile(temporary, contents, { mode: 0o600 });
      await fs.rename(temporary, file);
    },
    async remove(name) {
      await fs.unlink(this.file(name));
    },
    async list() {
      return fs.readdir(root);
    },
    async copyExclusive(fromName, toName) {
      await fs.copyFile(this.file(fromName), this.file(toName), constants.COPYFILE_EXCL);
    },
    async probe() {
      const token = randomUUID();
      const temporary = path.join(root, '.prime-storage-' + token + '.tmp');
      const committed = path.join(root, '.prime-storage-' + token + '.probe');
      try {
        await fs.mkdir(root, { recursive: true, mode: 0o700 });
        await fs.writeFile(temporary, token, { flag: 'wx', mode: 0o600 });
        await fs.rename(temporary, committed);
        if (await fs.readFile(committed, 'utf8') !== token) throw new Error('Storage round trip failed');
        await fs.unlink(committed);
        return { writable: true };
      } catch {
        return { writable: false, error: 'Inquiry storage is unavailable' };
      } finally {
        await Promise.allSettled([fs.unlink(temporary), fs.unlink(committed)]);
      }
    },
  };
}

export function createPostgresRecordStore({ databaseUrl = process.env.DATABASE_URL, connect } = {}) {
  let connectionAttempted = false;
  async function connection() {
    if (!databaseUrl) {
      throw new RecordStoreError('Postgres record store needs DATABASE_URL. No connection was attempted.', 'ENOTCONFIGURED');
    }
    connectionAttempted = true;
    if (typeof connect !== 'function') {
      throw new RecordStoreError('Postgres is selected, but this process has no database connector. No query was sent.', 'ENOTCONNECTED');
    }
    return connect(databaseUrl);
  }
  async function unavailable() {
    await connection();
    throw new RecordStoreError('Postgres record store is not executing queries in this build.', 'ENOTCONNECTED');
  }
  return {
    driver: 'postgres',
    schema: POSTGRES_RECORD_SCHEMA,
    connectionAttempted: () => connectionAttempted,
    file() {
      return null;
    },
    async ensure() { await unavailable(); },
    async read() { await unavailable(); },
    async readText() { await unavailable(); },
    async writeAtomic() { await unavailable(); },
    async remove() { await unavailable(); },
    async list() { await unavailable(); },
    async copyExclusive() { await unavailable(); },
    async probe() {
      if (!databaseUrl) return { writable: false, error: 'Inquiry storage is unavailable' };
      try {
        await connection();
      } catch {
        return { writable: false, error: 'Inquiry storage is unavailable' };
      }
      return { writable: false, error: 'Inquiry storage is unavailable' };
    },
  };
}
