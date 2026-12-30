import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET() {
  const id = String(process.env.NEXT_PUBLIC_META_PIXEL_ID || '').trim();
  return NextResponse.json(
    { id },
    { headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } },
  );
}
