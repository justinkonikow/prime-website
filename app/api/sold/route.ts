import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { readMemberSession, touchMemberSession } from '../../../lib/member-session.mjs';
import { memberSoldResult, publicSoldResult } from '../../../lib/member-sold.mjs';
import { VowError } from '../../../lib/vow-client.mjs';
import { assertVowRateLimit } from '../../../lib/vow-rate-limit.mjs';
import { appendVowAudit, auditDirectory } from '../../../lib/vow-audit.mjs';
import { clientAddress } from '../../../lib/client-address.mjs';
import { requestIsSecure } from '../../../lib/request-origin.mjs';

export async function GET(request: Request) {
  const jar = await cookies();
  const current = jar.get('prime_member')?.value;
  const touched = current ? touchMemberSession(current, process.env, Date.now()) : null;
  const session = touched?.payload || readMemberSession(current, process.env, Date.now());
  const query = Object.fromEntries(new URL(request.url).searchParams);
  try {
    assertVowRateLimit({ key: 'search:' + (session?.email || clientAddress(request)), limit: 30, windowMs: 10 * 60 * 1000 });
    const { mode, result } = await memberSoldResult(query, session);
    await appendVowAudit({
      directory: auditDirectory(),
      action: 'vow.search',
      actor: session?.email || '',
      role: session?.role || '',
      detail: { city: result.city, count: result.displayableCount, capped: result.capped, ip: clientAddress(request), sessionId: session?.sid || '' },
    });
    const response = NextResponse.json(
      { mode, ...publicSoldResult(result) },
      { headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } },
    );
    if (touched) {
      response.cookies.set('prime_member', touched.token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: requestIsSecure(request),
        path: '/',
        expires: new Date(touched.payload.expiresAt),
      });
    }
    return response;
  } catch (error) {
    const status = error instanceof VowError ? error.status : 500;
    const message = error instanceof Error ? error.message : 'Sold search is unavailable.';
    return NextResponse.json({ error: message }, { status, headers: { 'cache-control': 'no-store' } });
  }
}
