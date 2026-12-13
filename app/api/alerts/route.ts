import { NextResponse } from 'next/server';
import { saveAlert } from '../../../../lib/alerts.mjs';

export async function POST(request: Request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 12000) return NextResponse.json({ ok: false, error: 'Alert too long.' }, { status: 413 });
  let raw: unknown;
  try { raw = await request.json(); }
  catch { return NextResponse.json({ ok: false, error: 'Invalid alert.' }, { status: 400 }); }
  try {
    const result = await saveAlert(raw);
    return NextResponse.json(result.body, { status: result.status, headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid alert.';
    const status = /email|consent|name|Invalid/.test(message) ? 400 : 503;
    return NextResponse.json({ ok: false, error: status === 400 ? message : 'The alert could not be saved. Call 519 473 9992.' }, { status });
  }
}
