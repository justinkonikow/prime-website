import { NextResponse } from 'next/server';
import { AGENT_COMP_COOKIE, redeemAgentLink } from '../../../../lib/agent-comp.mjs';
import { publicUrl, requestIsSecure } from '../../../../lib/request-origin.mjs';

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token') || '';
  const back = publicUrl(request, '/sold/');
  try {
    const { token: cookie, payload } = await redeemAgentLink({ token, env: process.env });
    const response = NextResponse.redirect(back, 303);
    response.cookies.set(AGENT_COMP_COOKIE, cookie, {
      httpOnly: true,
      sameSite: 'lax',
      secure: requestIsSecure(request),
      path: '/',
      expires: new Date(payload.expiresAt),
    });
    return response;
  } catch {
    back.searchParams.set('agentError', 'This sign-in link is not valid.');
    return NextResponse.redirect(back, 303);
  }
}
