import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { AGENT_COMP_COOKIE, agentCompResult, readAgentCompSession, saveCompSelection } from '../../../../lib/agent-comp.mjs';
import { VowError } from '../../../../lib/vow-client.mjs';
import { publicUrl } from '../../../../lib/request-origin.mjs';

export async function POST(request: Request) {
  const form = await request.formData();
  const back = publicUrl(request, '/sold/');
  const jar = await cookies();
  const session = readAgentCompSession(jar.get(AGENT_COMP_COOKIE)?.value, process.env, Date.now());
  if (!session) {
    back.searchParams.set('agentError', 'Please sign in as a licensed PRIME agent.');
    return NextResponse.redirect(back, 303);
  }
  const query = {
    city: String(form.get('city') || ''),
    propertyType: String(form.get('propertyType') || ''),
    minBeds: String(form.get('minBeds') || ''),
    minBaths: String(form.get('minBaths') || ''),
    maxBaths: String(form.get('maxBaths') || ''),
    preset: String(form.get('preset') || '90'),
    soldFrom: String(form.get('soldFrom') || ''),
    soldTo: String(form.get('soldTo') || ''),
    minPrice: String(form.get('minPrice') || ''),
    maxPrice: String(form.get('maxPrice') || ''),
  };
  try {
    const { result } = await agentCompResult(query, session, process.env);
    await saveCompSelection({
      session,
      ids: form.getAll('id').map(value => String(value)),
      listings: result.displayable,
      env: process.env,
    });
    return NextResponse.redirect(publicUrl(request, '/sold/comps/'), 303);
  } catch (error) {
    back.searchParams.set('agentError', error instanceof VowError ? error.message : 'Those comps could not be saved.');
    back.searchParams.set('city', query.city);
    return NextResponse.redirect(back, 303);
  }
}
