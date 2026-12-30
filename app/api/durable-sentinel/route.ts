import { NextResponse } from 'next/server';
import { durableVerdict } from '../../../lib/durable-sentinel.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const verdict = await durableVerdict();
  return new NextResponse(verdict, {
    status: verdict === 'PASS' ? 200 : 503,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}
