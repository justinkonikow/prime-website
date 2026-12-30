import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { addGeocodePoint, createGeocodeIndex, encodeIndex, finishGeocodeIndex, pointFromFeature } from '../lib/local-geocode.mjs';

const input = process.argv[2];
const output = process.argv[3] || path.join(process.cwd(), 'data', 'map', 'geocode-index.json.gz');

if (!input) {
  console.error('usage: node scripts/build-geocode-index.mjs <addresses.osm.pbf> [output.json.gz]');
  process.exit(1);
}

const index = createGeocodeIndex();
const child = spawn('osmium', ['export', '-f', 'geojsonseq', '--geometry-types=point,polygon', input], { stdio: ['ignore', 'pipe', 'inherit'] });
const lines = readline.createInterface({ input: child.stdout });
for await (const line of lines) {
  const text = line.replace(/^\u001e/, '').trim();
  if (!text) continue;
  let feature;
  try { feature = JSON.parse(text); }
  catch { continue; }
  addGeocodePoint(index, pointFromFeature(feature));
}
const code = await new Promise(resolve => child.on('close', resolve));
if (code !== 0) process.exit(code || 1);
const encoded = encodeIndex(finishGeocodeIndex(index));
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, zlib.gzipSync(Buffer.from(JSON.stringify(encoded))));
console.log(`wrote ${output} ${fs.statSync(output).size} bytes`);
