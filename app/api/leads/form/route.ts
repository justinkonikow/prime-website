import { NextResponse } from 'next/server';
import { acceptLead, validateLead } from '../../../../lib/leads.mjs';
import { publicUrl } from '../../../../lib/request-origin.mjs';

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
