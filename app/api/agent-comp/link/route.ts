import { NextResponse } from 'next/server';
import { requestAgentLink } from '../../../../lib/agent-comp.mjs';
import { VowError } from '../../../../lib/vow-client.mjs';
import { assertVowRateLimit } from '../../../../lib/vow-rate-limit.mjs';
import { clientAddress } from '../../../../lib/client-address.mjs';
import { getRequestOrigin, publicUrl } from '../../../../lib/request-origin.mjs';

export async function POST(request: Request) {
  const form = await request.formData();
  const email = String(form.get('email') || '');
  const back = publicUrl(request, '/sold/');
  try {
    assertVowRateLimit({ key: 'agent-link:' + clientAddress(request), limit: 8, windowMs: 15 * 60 * 1000 });
    await requestAgentLink({ email, env: process.env, origin: getRequestOrigin(request) });
    back.searchParams.set('agent', 'sent');
  } catch (error) {
    back.searchParams.set('agentError', error instanceof VowError ? error.message : 'Sign-in failed.');
  }
  return NextResponse.redirect(back, 303);
}
