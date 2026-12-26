import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { searchActiveResidential } from '../lib/active-listings.mjs';
import {
  BOARD_CATALOG, acceptBoardTerms, combineBoards, createBoardState, ingest, noteAccess, publicIdxBlocks,
  runSync, separateQueries, vowAccessOpen,
} from '../lib/board-layer.mjs';
import { smokeBase, writeSmokeLog } from '../scripts/smoke.mjs';

const NOW = Date.parse('2026-12-15T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

function feed(rows) {
  return async () => ({
    ok: true,
    status: 200,
    headers: { get: () => new Date(NOW).toUTCString() },
    json: async () => ({ value: rows, '@odata.count': rows.length }),
  });
}

function row(id, extra = {}) {
  return {
    ListingKey: id,
    StandardStatus: 'Active',
    MlsStatus: 'Active',
    TransactionType: 'For Sale',
    PropertyType: 'Residential',
    InternetEntireListingDisplayYN: true,
    InternetAddressDisplayYN: true,
    ListOfficeName: 'Synthetic Brokerage',
    UnparsedAddress: 'Synthetic 1 Example Street',
    City: 'London',
    ...extra,
  };
}

test('public display drops expired rows and withholds a closed address', async () => {
  const result = await searchActiveResidential({}, {
    env: { AMPRE_IDX_TOKEN: 'fixture-token' },
    now: NOW,
    fetchImpl: feed([
      row('SYNTH-EXP', { MlsStatus: 'Expired' }),
      row('SYNTH-OLD', { StandardStatus: 'Expired' }),
      row('SYNTH-HIDE', { InternetAddressDisplayYN: false, UnparsedAddress: 'Synthetic Hidden Road' }),
      row('SYNTH-SHOW'),
    ]),
  });
  assert.deepEqual(result.listings.map(item => item.id), ['SYNTH-HIDE', 'SYNTH-SHOW']);
  assert.equal(result.listings[0].address, null);
  assert.equal(result.listings[1].address, 'Synthetic 1 Example Street');
  assert.equal(JSON.stringify(result).includes('Synthetic Hidden Road'), false);
  assert.equal(JSON.stringify(result).includes('fixture-token'), false);
});

test('each board stays in its own namespace', async () => {
  const names = Object.keys(BOARD_CATALOG);
  assert.deepEqual(names, [
    'trreb_idx', 'trreb_vow', 'sarnia_idx', 'sarnia_vow', 'ck_idx', 'ck_vow', 'cornerstone_idx', 'cornerstone_vow',
  ]);
  const envs = new Set();
  for (const spec of Object.values(BOARD_CATALOG)) {
    assert.ok(spec.syncEveryMinutes >= 15 && spec.syncEveryMinutes <= 60);
    assert.equal(spec.reconcile, 'daily');
    assert.equal(spec.maxDisplayAgeMs, DAY);
    assert.ok(spec.disclaimer.includes('listing brokerage') || spec.disclaimer.includes('Listing information') || spec.disclaimer.includes('courtesy') || spec.licence_type === 'vow');
    assert.equal(envs.has(spec.credentialEnv), false);
    envs.add(spec.credentialEnv);
  }
  assert.equal(BOARD_CATALOG.sarnia_idx.noPooling, true);
  assert.equal(BOARD_CATALOG.sarnia_idx.retentionMs, DAY);
  assert.equal(BOARD_CATALOG.sarnia_idx.accessLogMonths, 12);

  const state = createBoardState();
  const env = { TRREB_IDX_TOKEN: 'fixture-token', TRREB_IDX_AGREEMENT_ID: 'fixture-trreb-idx' };
  const synced = await runSync(state, 'trreb_idx', {
    env,
    now: NOW,
    source: async () => [
      row('SYNTH-T'),
      row('SYNTH-E', { MlsStatus: 'Expired' }),
      row('SYNTH-H', { InternetAddressDisplayYN: false, UnparsedAddress: 'Synthetic Hidden Road' }),
    ],
  });
  assert.equal(synced.ok, true);
  assert.equal(JSON.stringify(synced).includes('fixture-token'), false);
  ingest(state, 'sarnia_idx', [row('SYNTH-S', { City: 'Synthetic Shore' })], NOW);
  assert.throws(() => ingest(state, 'ck_idx', [{ ...row('SYNTH-X'), source_board: 'trreb' }], NOW));
  assert.throws(() => combineBoards());

  const blocks = separateQueries(state, ['trreb_idx', 'sarnia_idx'], NOW);
  assert.equal(blocks.length, 2);
  assert.deepEqual(blocks[0].listings.map(item => item.id), ['SYNTH-T', 'SYNTH-H']);
  assert.equal(blocks[0].listings[0].source_board, 'trreb');
  assert.equal(blocks[0].listings[0].licence_type, 'idx');
  assert.equal(blocks[0].listings[0].agreement_id, 'fixture-trreb-idx');
  assert.equal(blocks[0].listings[1].address, null);
  assert.equal(blocks[1].listings[0].source_board, 'sarnia');
  assert.equal(JSON.stringify(blocks).includes('Synthetic Hidden Road'), false);
  assert.notEqual(blocks[0].disclaimer, blocks[1].disclaimer);

  const pub = publicIdxBlocks(state, NOW);
  assert.equal(pub.some(block => block.namespace.endsWith('_vow')), false);
  assert.equal(pub.some(block => block.namespace === 'trreb_idx'), true);

  const quiet = await runSync(state, 'trreb_vow', { env: {}, now: NOW });
  assert.equal(quiet.ok, false);
  assert.equal(quiet.reason, 'missing-credential');
  const offline = await runSync(state, 'trreb_vow', { env: { TRREB_VOW_TOKEN: 'fixture-token' }, now: NOW });
  assert.equal(offline.reason, 'fixture-source-required');
});

test('vow terms renew per board and sarnia keeps its own access rules', () => {
  const state = createBoardState();
  assert.throws(() => acceptBoardTerms(state, 'trreb_idx', { email: 'synthetic@example.invalid', at: NOW }));
  acceptBoardTerms(state, 'trreb_vow', { email: 'synthetic@example.invalid', at: NOW });
  acceptBoardTerms(state, 'sarnia_vow', { email: 'synthetic@example.invalid', at: NOW });
  assert.equal(vowAccessOpen(state, 'trreb_vow', 'synthetic@example.invalid', NOW + 89 * DAY), true);
  assert.equal(vowAccessOpen(state, 'trreb_vow', 'synthetic@example.invalid', NOW + 90 * DAY), false);
  assert.equal(vowAccessOpen(state, 'sarnia_vow', 'synthetic@example.invalid', NOW + 10 * DAY), true);
  acceptBoardTerms(state, 'trreb_vow', { email: 'synthetic@example.invalid', at: NOW + 90 * DAY });
  assert.equal(vowAccessOpen(state, 'trreb_vow', 'synthetic@example.invalid', NOW + 90 * DAY), true);

  ingest(state, 'sarnia_idx', [row('SYNTH-OLD')], NOW - DAY - 1);
  assert.deepEqual(separateQueries(state, ['sarnia_idx'], NOW)[0].listings, []);
  assert.equal(state.sarnia_idx.records.length, 0);
  ingest(state, 'trreb_idx', [row('SYNTH-KEEP')], NOW - DAY - 1);
  assert.deepEqual(separateQueries(state, ['trreb_idx'], NOW)[0].listings, []);
  assert.equal(state.trreb_idx.records.length, 1);

  assert.throws(() => noteAccess(state, 'sarnia_idx', { actor: 'synthetic', action: 'view', address: 'Synthetic 1 Example Street' }, NOW));
  noteAccess(state, 'sarnia_idx', { actor: 'synthetic', action: 'view' }, NOW - 400 * DAY);
  noteAccess(state, 'sarnia_idx', { actor: 'synthetic', action: 'view' }, NOW);
  assert.equal(state.sarnia_idx.access.length, 1);
  assert.equal(state.sarnia_idx.access[0].action, 'view');
});

test('the scatter map stays off and the smoke command prints only pass or fail', async () => {
  const board = await fs.readFile('components/AreaBoard.tsx', 'utf8');
  const sections = await fs.readFile('components/BoardSections.tsx', 'utf8');
  const smoke = await fs.readFile('scripts/smoke.mjs', 'utf8');
  const ci = await fs.readFile('.github/workflows/ci.yml', 'utf8');
  assert.match(board, /data-map-panel/);
  assert.doesNotMatch(board, /area-map|area-pin/);
  assert.match(sections, /data-board=\{block\.namespace\}/);
  assert.match(sections, /block\.disclaimer/);
  assert.match(sections, /Listing brokerage:/);
  assert.match(smoke, /console\.log\(verdict\)/);
  assert.doesNotMatch(smoke, /console\.log\('smoke ok/);
  assert.match(ci, /npm run smoke/);
  assert.match(ci, /SMOKE_BASE_URL=http:\/\/localhost:3065/);
  assert.match(ci, /PRIME_PREFLIGHT_FIXTURES/);
  assert.doesNotMatch(ci, /prototype\.primebrokerage\.ca/);
  assert.match(smoke, /SMOKE_BASE_URL/);
  assert.equal(smokeBase({ SMOKE_BASE_URL: 'http://localhost:3065/' }), 'http://localhost:3065');
  assert.equal(smokeBase({ SMOKE_BASE: 'https://prototype.primebrokerage.ca/' }), 'https://prototype.primebrokerage.ca');
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-smoke-'));
  const file = path.join(directory, 'smoke.log');
  const verdict = await writeSmokeLog([], file);
  assert.equal(verdict, 'PASS');
  const failed = await writeSmokeLog(['signed-out sold page failed the gate'], file);
  assert.equal(failed, 'FAIL');
  const mode = (await fs.stat(file)).mode & 0o777;
  assert.equal(mode, 0o600);
});
