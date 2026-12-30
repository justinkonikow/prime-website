import { NextResponse } from 'next/server';
import { acceptLead, validateLead } from '../../../../lib/leads.mjs';
import { publicUrl } from '../../../../lib/request-origin.mjs';

function parseJson(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || !value) return undefined;
  try { return JSON.parse(value); }
  catch { return undefined; }
}

export async function POST(request: Request) {
  const form = await request.formData();
  const payload = {
    name: form.get('name'),
    email: form.get('email'),
    phone: form.get('phone'),
    message: form.get('message'),
    city: form.get('city'),
    propertyAddress: form.get('propertyAddress'),
    intent: form.get('intent') || 'sell',
    kind: form.get('kind') || 'walkthrough',
    subject: form.get('subject') || 'Valuation request',
    sourcePage: form.get('sourcePage') || '/home-valuation/',
    consent: form.get('consent') === 'yes',
    inquiry_id: form.get('inquiry_id'),
    first_discovery: parseJson(form.get('first_discovery')),
    current_inquiry: parseJson(form.get('current_inquiry')),
  };
  const back = publicUrl(request, '/home-valuation/');
  try {
    validateLead(payload);
    const result = await acceptLead(payload);
    back.search = result.status >= 400 ? 'error=1' : 'submitted=1';
  } catch {
    back.search = 'error=1';
  }
  return NextResponse.redirect(back, 303);
}
