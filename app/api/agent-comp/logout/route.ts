import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { AGENT_COMP_COOKIE, endAgentSession, readAgentCompSession } from '../../../../lib/agent-comp.mjs';
import { publicUrl, requestIsSecure } from '../../../../lib/request-origin.mjs';

export async function POST(request: Request) {
  const jar = await cookies();
  const session = await readAgentCompSession(jar.get(AGENT_COMP_COOKIE)?.value, process.env, Date.now());
  if (session) await endAgentSession(session, process.env);
  const response = NextResponse.redirect(publicUrl(request, '/sold/'), 303);
  response.cookies.set(AGENT_COMP_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: requestIsSecure(request),
    path: '/',
    maxAge: 0,
  });
  return response;
}
