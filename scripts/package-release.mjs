import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { withheldArticlePhotos } from './withheld-content.mjs';

const source = process.cwd();
if (!process.argv[2]) throw Error('Specify a new release directory outside the website source');
const target = path.resolve(process.argv[2]);
if (target === source || target.startsWith(source + path.sep)) throw Error('Release directory must be outside the website source');
// Refuse stale build output before creating a release directory.
for (const name of withheldArticlePhotos) {
  try { await fs.lstat(path.join(source, 'dist/content', name)); }
  catch (error) { if (error.code === 'ENOENT') continue; throw error; }
  throw Error('Build contains withheld article photos; rebuild before packaging');
}
// A fresh directory avoids overwriting a previously prepared release.
await fs.mkdir(target);
const files = ['package.json', 'package-lock.json', 'server.mjs', 'lib', 'dist'];
const generatedReferences = await fs.readFile(path.join(source, 'dist/index.html'), 'utf8') + '\n' +
  (await Promise.all((await fs.readdir(path.join(source, 'dist/assets')))
    .filter(name => /^index-.*\.js$/.test(name))
    .map(name => fs.readFile(path.join(source, 'dist/assets', name), 'utf8')))).join('\n');
async function copyPrepared(file, destination, group) {
  const stat = await fs.lstat(file);
  if (stat.isSymbolicLink()) throw Error('Symlinks are not permitted in a review release');
  if (stat.isDirectory()) {
    await fs.mkdir(destination);
    for (const name of (await fs.readdir(file)).sort()) await copyPrepared(path.join(file, name), path.join(destination, name), group);
    return;
  }
  if (group === 'dist') {
    const filename = path.basename(file);
    const referenced = generatedReferences.includes(filename) || generatedReferences.includes(encodeURIComponent(filename));
    if (!referenced && /^(index|blog|privacy) [2-9]\d*\.(html|json)$/.test(filename)) return;
    const match = filename.match(/^(.*) 2(\.[^.]+)$/);
    if (!referenced && match) {
      try { if ((await fs.readFile(file)).equals(await fs.readFile(path.join(path.dirname(file), match[1] + match[2])))) return; }
      catch { /* Keep a file whose counterpart cannot be verified. */ }
    }
  }
  // Read/write verified bytes rather than relying on a platform recursive-copy
  // operation that stalled during the previous review package preparation.
  await fs.writeFile(destination, await fs.readFile(file));
}
for (const name of files) await copyPrepared(path.join(source, name), path.join(target, name), name);
await fs.mkdir(path.join(target, 'public'));
await fs.writeFile(path.join(target, 'public/blog.json'), await fs.readFile(path.join(source, 'public/blog.json')));
await fs.writeFile(path.join(target, 'RELEASE.md'), `# PRIME review release

This package is a built Node website candidate. It is not approved for production activation.
Requires Node.js 22 or newer. Run npm ci --omit=dev, then npm start from this directory.
The source package metadata is preserved for dependency-lock consistency; build/test scripts require the development checkout.

Supply existing FUB/SMTP settings through the hosting environment. Set HOST and PORT for the approved host. Set LEAD_DIRECTORY to a persistent writable volume outside the release, shared by only one running Node instance. Do not copy private environment files or the outbox into this release. Leave PRIME_PUBLIC unset for review.

/api/health reports liveness and queue state. /api/ready must return HTTP 200 with ready=true for operational lead processing. This does not confirm inbox delivery, persistent hosting, licensed feed coverage, current business facts or launch approval.

Replacing or rolling back this release must retain the same outbox volume. Do not start two release instances against it. Hosted persistence/restart, lead delivery and content/data approval remain required before domain cutover.
`);
const manifest = [];
async function inventory(directory) {
  for (const name of (await fs.readdir(directory)).sort()) {
    const file = path.join(directory, name);
    const stat = await fs.lstat(file);
    if (stat.isSymbolicLink()) throw Error('Symlinks are not permitted in a review release');
    if (stat.isDirectory()) await inventory(file);
    else {
      const relative = path.relative(target, file).split(path.sep).join('/');
      if (/(^|\/)(\.env[^/]*|data|node_modules|content\/legacy-.*review\.json)$/.test(relative)) throw Error('Unexpected private/development file');
      manifest.push({ path: relative, bytes: stat.size, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex') });
    }
  }
}
await inventory(target);
await fs.writeFile(path.join(target, 'release-manifest.json'), JSON.stringify({ createdAt: new Date().toISOString(), files: manifest }, null, 2) + '\n');
console.log(JSON.stringify({ directory: target, files: manifest.length, bytes: manifest.reduce((sum, file) => sum + file.bytes, 0) }));
