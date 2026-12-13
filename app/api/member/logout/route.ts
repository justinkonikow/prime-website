import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { readMemberSession } from '../../../../lib/member-session.mjs';
import { appendVowAudit, auditDirectory } from '../../../../lib/vow-audit.mjs';

export async function POST(request: Request) {
  const jar = await cookies();
  const session = readMemberSession(jar.get('prime_member')?.value, process.env, Date.now());
  await appendVowAudit({
    directory: auditDirectory(),
    action: 'vow.logout',
    actor: session?.email || '',
    role: session?.role || '',
  });
  const response = NextResponse.redirect(new URL('/sold', request.url), 303);
  response.cookies.set('prime_member', '', { httpOnly: true, path: '/', maxAge: 0 });
  return response;
}
