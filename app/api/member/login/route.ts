import { NextResponse } from 'next/server';
import { authenticateMember } from '../../../../lib/member-session.mjs';
import { VowError } from '../../../../lib/vow-client.mjs';
import { appendVowAudit, auditDirectory } from '../../../../lib/vow-audit.mjs';
import { assertVowRateLimit } from '../../../../lib/vow-rate-limit.mjs';
import { clientAddress } from '../../../../lib/client-address.mjs';
import { publicUrl, requestIsSecure } from '../../../../lib/request-origin.mjs';
import { openRosterMemberAccounts } from '../../../../lib/roster-members.mjs';

export async function POST(request: Request) {
  const form = await request.formData();
  const email = String(form.get('email') || '');
  const ip = clientAddress(request);
  let accounts = null;
  if (process.env.MEMBER_DIRECTORY) {
    try { accounts = openRosterMemberAccounts(process.env); }
    catch (error) {
      accounts = { login: async () => { throw error; } };
    }
  }
  try {
    assertVowRateLimit({ key: 'login:' + ip, limit: 8, windowMs: 15 * 60 * 1000 });
    const { token, payload } = await authenticateMember({
      email,
      password: String(form.get('password') || ''),
      env: process.env,
      accounts,
    });
    await appendVowAudit({
      directory: auditDirectory(),
      action: payload.role === 'reviewer' ? 'vow.reviewer.login' : 'vow.login',
      actor: payload.email,
      role: payload.role,
      detail: { ip, sessionId: payload.sid || '' },
    });
    const response = NextResponse.redirect(publicUrl(request, '/sold/'), 303);
    response.cookies.set('prime_member', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: requestIsSecure(request),
      path: '/',
      expires: new Date(payload.expiresAt),
    });
    return response;
  } catch (error) {
    await appendVowAudit({
      directory: auditDirectory(),
      action: 'vow.login.denied',
      actor: email.slice(0, 254),
      detail: { status: error instanceof VowError ? error.status : 500, ip },
    });
    const message = error instanceof VowError ? error.message : 'Sign-in failed.';
    const back = publicUrl(request, '/sold/');
    back.searchParams.set('error', message);
    return NextResponse.redirect(back, 303);
  }
}
