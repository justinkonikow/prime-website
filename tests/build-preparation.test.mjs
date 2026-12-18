import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { prepareDist } from '../scripts/prepare-dist.mjs';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'prime-build-test-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.mkdir(path.join(root, 'dist'));
  await fs.writeFile(path.join(root, 'dist/index.html'), 'previous working page');
  return root;
}

test('served output survives compilation failure and staging is cleaned', async t => {
  const root = await fixture(t);
  await assert.rejects(prepareDist(root, async output => {
    await fs.mkdir(output);
    await fs.writeFile(path.join(output, 'index.html'), 'incomplete page');
    throw Error('compile failed');
  }), /compile failed/);
  assert.equal(await fs.readFile(path.join(root, 'dist/index.html'), 'utf8'), 'previous working page');
  assert.deepEqual(await fs.readdir(root), ['dist']);
});

test('missing generated assets prevent replacement of working output', async t => {
  const root = await fixture(t);
  await assert.rejects(prepareDist(root, async output => {
    await fs.mkdir(output);
    await fs.writeFile(path.join(output, 'index.html'), '<script src="/assets/missing.js"></script>');
  }), { code: 'ENOENT' });
  assert.equal(await fs.readFile(path.join(root, 'dist/index.html'), 'utf8'), 'previous working page');
});

test('working output remains available during compilation and complete build replaces it', async t => {
  const root = await fixture(t);
  const html = '<script src="/assets/app.js"></script>';
  await prepareDist(root, async output => {
    await fs.mkdir(path.join(output, 'assets'), { recursive: true });
    await fs.writeFile(path.join(output, 'index.html'), html);
    assert.equal(await fs.readFile(path.join(root, 'dist/index.html'), 'utf8'), 'previous working page');
    await fs.writeFile(path.join(output, 'assets/app.js'), 'complete');
  });
  assert.equal(await fs.readFile(path.join(root, 'dist/index.html'), 'utf8'), html);
  assert.equal(await fs.readFile(path.join(root, 'dist/assets/app.js'), 'utf8'), 'complete');
  assert.deepEqual(await fs.readdir(root), ['dist']);
});

 test('withheld article photos are excluded while originals and other assets survive', async t => {
  const root = await fixture(t);
  const originals = path.join(root, 'public/content');
  await fs.mkdir(originals, { recursive: true });
  for (const name of ['ln-1.jpg', 'ln-2.jpg', 'ln-3.jpg', 'retained.jpg'])
    await fs.writeFile(path.join(originals, name), 'synthetic image');
  await prepareDist(root, async output => {
    await fs.mkdir(path.join(output, 'assets'), { recursive: true });
    await fs.cp(originals, path.join(output, 'content'), { recursive: true });
    await fs.writeFile(path.join(output, 'index.html'), '<script src="/assets/app.js"></script>');
    await fs.writeFile(path.join(output, 'assets/app.js'), 'complete');
  });
  assert.deepEqual(await fs.readdir(path.join(root, 'dist/content')), ['retained.jpg']);
  assert.equal((await fs.readdir(originals)).length, 4);
});
