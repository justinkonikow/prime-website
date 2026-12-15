import { NextResponse } from 'next/server';
import { isOpenCallChoice } from '../../../lib/call-times.mjs';
import { acceptLead, validateLead } from '../../../lib/leads.mjs';

export async function POST(request: Request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 12000) return NextResponse.json({ ok: false, error: 'Inquiry too long.' }, { status: 413 });
  let raw: unknown;
  try { raw = await request.json(); }
  catch { return NextResponse.json({ ok: false, error: 'Invalid inquiry.' }, { status: 400 }); }
  try { validateLead(raw); }
  catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid inquiry.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
  const preferred = raw && typeof raw === 'object' && 'preferredTime' in raw ? String((raw as { preferredTime?: unknown }).preferredTime || '') : '';
  if (/Morning|Afternoon|Evening/.test(preferred) && !isOpenCallChoice(preferred)) {
    return NextResponse.json({ ok: false, error: 'Choose a later time. That slot needs two hours notice.' }, { status: 400 });
  }
  try {
    const result = await acceptLead(raw);
    return NextResponse.json(result.body, { status: result.status, headers: { 'cache-control': 'no-store' } });
  } catch {
    return NextResponse.json({
      ok: false,
      error: 'Your inquiry could not be saved. Please call 519 473 9992 or email info@primebrokerage.ca.',
    }, { status: 503 });
  }
}
