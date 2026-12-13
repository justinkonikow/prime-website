import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { readMemberSession } from '../../../../lib/member-session.mjs';
import { appendVowAudit, auditDirectory } from '../../../../lib/vow-audit.mjs';
import { clientAddress } from '../../../../lib/client-address.mjs';
import { publicUrl, requestIsSecure } from '../../../../lib/request-origin.mjs';

export async function POST(request: Request) {
  const jar = await cookies();
  const session = readMemberSession(jar.get('prime_member')?.value, process.env, Date.now());
  await appendVowAudit({
    directory: auditDirectory(),
    action: 'vow.logout',
    actor: session?.email || '',
    role: session?.role || '',
    detail: { ip: clientAddress(request), sessionId: session?.sid || '' },
  });
  const response = NextResponse.redirect(publicUrl(request, '/sold/'), 303);
  response.cookies.set('prime_member', '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: requestIsSecure(request),
    path: '/',
    maxAge: 0,
  });
  return response;
}
