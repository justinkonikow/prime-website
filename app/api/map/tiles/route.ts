import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { readTileRange, tileArchivePath } from '../../../../lib/map-tiles.mjs';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function headersFor(result: { status: number; start?: number; end?: number; size: number }) {
  const headers = new Headers({
    'accept-ranges': 'bytes',
    'content-type': 'application/octet-stream',
    'cache-control': 'public, max-age=86400',
    'x-robots-tag': 'noindex, nofollow',
  });
  if (result.status === 416) {
    headers.set('content-range', `bytes */${result.size}`);
    return headers;
  }
  if (result.start == null || result.end == null) return headers;
  headers.set('content-length', String(result.end - result.start + 1));
  if (result.status === 206) headers.set('content-range', `bytes ${result.start}-${result.end}/${result.size}`);
  return headers;
}

async function tileResult(request: Request) {
  return readTileRange(tileArchivePath(), request.headers.get('range'));
}

export async function GET(request: Request) {
  const result = await tileResult(request);
  if (result.status === 404 || result.status === 416) return new Response(null, { status: result.status, headers: headersFor(result) });
  if (result.status === 206 && result.body) return new Response(result.body, { status: 206, headers: headersFor(result) });
  const stream = createReadStream(tileArchivePath(), { start: result.start, end: result.end });
  return new Response(Readable.toWeb(stream) as ReadableStream, { status: 200, headers: headersFor(result) });
}

export async function HEAD(request: Request) {
  const result = await tileResult(request);
  return new Response(null, { status: result.status === 200 ? 200 : result.status, headers: headersFor(result) });
}
