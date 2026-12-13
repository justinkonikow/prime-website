'use client';

import { useState } from 'react';

export function SpecialistInquiry({
  sourcePage,
  assetClass,
  heading,
  area = '',
}: {
  sourcePage: string;
  assetClass: string;
  heading: string;
  area?: string;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get('consent') !== 'yes') {
      setStatus('Please agree to be contacted about this inquiry.');
      return;
    }
    setPending(true);
    setStatus(null);
    try {
      const response = await fetch('/api/leads/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          message: form.get('message'),
          city: area,
          intent: 'general',
          kind: 'info',
          asset: assetClass === 'farms_land' ? 'farm' : assetClass === 'waterfront' ? 'recreational' : assetClass === 'commercial' ? 'commercial' : 'residential',
          assetClass,
          sourcePage,
          subject: heading,
          consent: true,
        }),
      });
      const data = await response.json();
      setStatus(!response.ok || data.ok === false
        ? (data.error || 'The inquiry was not saved. Call 519 473 9992.')
        : 'Thank you. A PRIME specialist will follow up. Reference ' + data.reference);
    } catch {
      setStatus('The inquiry was not saved. Call 519 473 9992 or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="inquiry-form" onSubmit={onSubmit}>
      <h2>{heading}</h2>
      <p>Three details are enough. An inquiry does not create a representation agreement.</p>
      <label className="field"><span>Name</span><input name="name" required autoComplete="name" maxLength={160} /></label>
      <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
      <label className="field"><span>What do you need?</span><textarea name="message" required rows={4} maxLength={4000} /></label>
      <label className="check">
        <input name="consent" type="checkbox" value="yes" required />
        <span>I agree to be contacted about this inquiry. PRIME will store it in Follow Up Boss and email info@primebrokerage.ca.</span>
      </label>
      <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send to a specialist'}</button>
      {status ? <p role="status">{status}</p> : null}
    </form>
  );
}
