import { NextResponse } from 'next/server';
import { handleInsidersSignup } from '../../../lib/insiders-signup.mjs';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 8000) return NextResponse.json({ ok: false, error: 'Please check the form and try again.' }, { status: 413 });
  const result = await handleInsidersSignup(request);
  return NextResponse.json(result.body, { status: result.status, headers: { 'cache-control': 'no-store' } });
}
