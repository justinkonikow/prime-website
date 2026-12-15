import { NextResponse } from 'next/server';
import { AGENT_COMP_COOKIE } from '../../../../lib/agent-comp.mjs';
import { publicUrl } from '../../../../lib/request-origin.mjs';

export async function POST(request: Request) {
  const response = NextResponse.redirect(publicUrl(request, '/sold/'), 303);
  response.cookies.set(AGENT_COMP_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return response;
}
