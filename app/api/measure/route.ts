import { NextResponse } from 'next/server';
import { recordInteraction } from '../../../lib/lead-events.mjs';

export async function POST(request: Request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 2000) return NextResponse.json({ ok: false }, { status: 413 });
  let raw: unknown;
  try { raw = await request.json(); }
  catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  try {
    const event = await recordInteraction(raw);
    if (!event) return NextResponse.json({ ok: false }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  return NextResponse.json({ ok: true }, { headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } });
}
