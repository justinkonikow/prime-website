import path from 'node:path';
import { open, stat } from 'node:fs/promises';

const MAX_RANGE = 8 * 1024 * 1024;

export function tileArchivePath() {
  return path.join(process.cwd(), 'data', 'map', 'sw-ontario.pmtiles');
}

export async function readTileRange(file, rangeHeader) {
  let info;
  try {
    info = await stat(file);
  } catch {
    return { status: 404, size: 0 };
  }
  const size = info.size;
  if (!Number.isFinite(size) || size < 1) return { status: 404, size: 0 };
  if (!rangeHeader) {
    return { status: 200, start: 0, end: size - 1, size };
  }
  const match = /^bytes=(\d+)-(\d*)$/.exec(String(rangeHeader).trim());
  if (!match) return { status: 416, size };
  const start = Number(match[1]);
  let end = match[2] === '' ? size - 1 : Number(match[2]);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= size || end < start) {
    return { status: 416, size };
  }
  end = Math.min(end, size - 1, start + MAX_RANGE - 1);
  const length = end - start + 1;
  const handle = await open(file, 'r');
  try {
    const body = Buffer.alloc(length);
    const read = await handle.read(body, 0, length, start);
    if (read.bytesRead !== length) return { status: 416, size };
    return { status: 206, start, end, size, body };
  } finally {
    await handle.close();
  }
}
