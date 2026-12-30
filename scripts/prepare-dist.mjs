import fs from 'node:fs/promises';
import path from 'node:path';
import { withheldArticlePhotos } from './withheld-content.mjs';

// Compile away from the served directory. A failed build must leave the last
// working preview intact. This is local build preparation, not a hosting rollout.
export async function prepareDist(root, compile) {
  const staging = await fs.mkdtemp(path.join(root, '.prime-build-'));
  const output = path.join(staging, 'dist');
  const current = path.join(root, 'dist');
  const previous = path.join(staging, 'previous');
  let movedPrevious = false;
  try {
    await compile(output);
    // These three archived article photos have unresolved usage rights. Keep
    // source originals for review, but never copy them into a served build.
    for (const name of withheldArticlePhotos)
      await fs.rm(path.join(output, 'content', name), { force: true });
    const html = await fs.readFile(path.join(output, 'index.html'), 'utf8');
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)(?:[?#][^"]*)?"/g)].map(match => match[1]);
    if (!assets.length) throw Error('Built page has no assets');
    for (const asset of assets) {
      const file = path.resolve(output, '.' + asset);
      if (!file.startsWith(output + path.sep)) throw Error('Invalid built asset path');
      await fs.access(file);
    }
    try {
      await fs.rename(current, previous);
      movedPrevious = true;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    try {
      await fs.rename(output, current);
    } catch (error) {
      if (movedPrevious) {
        await fs.rename(previous, current);
        movedPrevious = false;
      }
      throw error;
    }
  } finally {
    // Preserve the previous directory if rollback itself failed, for recovery.
    if (!movedPrevious || await fs.access(current).then(() => true, () => false))
      await fs.rm(staging, { recursive: true, force: true });
  }
}
