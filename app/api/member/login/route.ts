import { NextResponse } from 'next/server';
import { loginMember } from '../../../../lib/member-session.mjs';
import { VowError } from '../../../../lib/vow-client.mjs';
import { appendVowAudit, auditDirectory } from '../../../../lib/vow-audit.mjs';
import { assertVowRateLimit } from '../../../../lib/vow-rate-limit.mjs';

function clientKey(request: Request) {
  return (request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim() || 'local';
}

export async function POST(request: Request) {
  const form = await request.formData();
  const email = String(form.get('email') || '');
  try {
    assertVowRateLimit({ key: 'login:' + clientKey(request), limit: 8, windowMs: 15 * 60 * 1000 });
    const { token, payload } = loginMember({
      email,
      password: String(form.get('password') || ''),
      env: process.env,
    });
    await appendVowAudit({
      directory: auditDirectory(),
      action: payload.role === 'reviewer' ? 'vow.reviewer.login' : 'vow.login',
      actor: payload.email,
      role: payload.role,
    });
    const response = NextResponse.redirect(new URL('/sold', request.url), 303);
    response.cookies.set('prime_member', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: new URL(request.url).protocol === 'https:',
      path: '/',
      expires: new Date(payload.expiresAt),
    });
    return response;
  } catch (error) {
    await appendVowAudit({
      directory: auditDirectory(),
      action: 'vow.login.denied',
      actor: email,
      detail: { status: error instanceof VowError ? error.status : 500 },
    });
    const message = error instanceof VowError ? error.message : 'Sign-in failed.';
    const back = new URL('/sold', request.url);
    back.searchParams.set('error', message);
    return NextResponse.redirect(back, 303);
  }
}
