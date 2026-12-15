import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { AGENT_COMP_COOKIE, readAgentCompSession, removeAllowlistPerson, saveAllowlistPerson } from '../../../../lib/agent-comp.mjs';
import { VowError } from '../../../../lib/vow-client.mjs';
import { publicUrl } from '../../../../lib/request-origin.mjs';

export async function POST(request: Request) {
  const form = await request.formData();
  const back = publicUrl(request, '/sold/agents/');
  const jar = await cookies();
  const session = await readAgentCompSession(jar.get(AGENT_COMP_COOKIE)?.value, process.env, Date.now());
  try {
    if (String(form.get('action') || '') === 'remove') {
      await removeAllowlistPerson({ actor: session, email: String(form.get('email') || ''), env: process.env });
    } else {
      await saveAllowlistPerson({
        actor: session,
        email: String(form.get('email') || ''),
        licensed: form.get('licensed') === 'yes',
        env: process.env,
      });
    }
    back.searchParams.set('saved', '1');
  } catch (error) {
    back.searchParams.set('error', error instanceof VowError ? error.message : 'The list could not be changed.');
  }
  return NextResponse.redirect(back, 303);
}
