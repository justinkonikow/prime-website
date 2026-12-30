import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { AGENT_COMP_COOKIE, acknowledgeAgentSession, readAgentCompSession } from '../../../../lib/agent-comp.mjs';
import { publicUrl } from '../../../../lib/request-origin.mjs';

export async function POST(request: Request) {
  const back = publicUrl(request, '/sold/');
  const jar = await cookies();
  const session = await readAgentCompSession(jar.get(AGENT_COMP_COOKIE)?.value, process.env, Date.now());
  const form = await request.formData();
  if (!session || form.get('ack') !== 'yes') {
    back.searchParams.set('agentError', 'Accept the member acknowledgement before a search.');
    return NextResponse.redirect(back, 303);
  }
  try {
    await acknowledgeAgentSession(session, process.env, Date.now());
  } catch {
    back.searchParams.set('agentError', 'Accept the member acknowledgement before a search.');
  }
  return NextResponse.redirect(back, 303);
}
