import { NextResponse } from 'next/server';
import { isOpenCallChoice } from '../../../lib/call-times.mjs';
import { handRaiseQualifies } from '../../../lib/hand-raise.mjs';
import { acceptLead, updateCallTime, validateLead } from '../../../lib/leads.mjs';

export async function POST(request: Request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 20000) return NextResponse.json({ ok: false, error: 'Inquiry too long.' }, { status: 413 });
  let raw: unknown;
  try { raw = await request.json(); }
  catch { return NextResponse.json({ ok: false, error: 'Invalid inquiry.' }, { status: 400 }); }
  const action = raw && typeof raw === 'object' && 'action' in raw ? String((raw as { action?: unknown }).action || '') : '';
  const preferred = raw && typeof raw === 'object' && 'preferredTime' in raw ? String((raw as { preferredTime?: unknown }).preferredTime || '') : '';
  if (/Morning|Afternoon|Evening/.test(preferred) && !isOpenCallChoice(preferred)) {
    return NextResponse.json({ ok: false, error: 'Choose a later time. That slot needs two hours notice.' }, { status: 400 });
  }
  if (action === 'update_call_time') {
    try {
      const result = await updateCallTime(raw);
      return NextResponse.json(result.body, { status: result.status, headers: { 'cache-control': 'no-store' } });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid inquiry.';
      const status = /original valuation|call time|email address|agree to be contacted/.test(message) ? 400 : 503;
      return NextResponse.json({ ok: false, error: status === 400 ? message : 'Your inquiry could not be saved. Please call 519-473-9992 or email info@primebrokerage.ca.' }, { status });
    }
  }
  try { validateLead(raw); }
  catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid inquiry.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
  const sourcePage = raw && typeof raw === 'object' && 'sourcePage' in raw ? String((raw as { sourcePage?: unknown }).sourcePage || '') : '';
  if (sourcePage.startsWith('/insiders/hand-raise')) {
    const handRaise = raw && typeof raw === 'object' && 'handRaise' in raw ? (raw as { handRaise?: { request?: unknown; timeline?: unknown; propertyAddress?: unknown } }).handRaise : undefined;
    const propertyAddress = raw && typeof raw === 'object' && 'propertyAddress' in raw ? String((raw as { propertyAddress?: unknown }).propertyAddress || '') : '';
    const qualifies = handRaiseQualifies({
      request: handRaise?.request,
      timeline: handRaise?.timeline,
      propertyAddress: propertyAddress || handRaise?.propertyAddress,
    });
    if (!qualifies) return NextResponse.json({ ok: true, qualified: false }, { headers: { 'cache-control': 'no-store' } });
  }
  try {
    const result = await acceptLead(raw);
    return NextResponse.json(result.body, { status: result.status, headers: { 'cache-control': 'no-store' } });
  } catch {
    return NextResponse.json({
      ok: false,
      error: 'Your inquiry could not be saved. Please call 519-473-9992 or email info@primebrokerage.ca.',
    }, { status: 503 });
  }
}
