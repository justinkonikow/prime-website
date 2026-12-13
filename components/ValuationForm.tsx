'use client';

import { useState } from 'react';

const TYPES = [
  ['residential', 'Residential'],
  ['luxury', 'Luxury'],
  ['waterfront', 'Waterfront'],
  ['farms_land', 'Farm or land'],
  ['commercial', 'Commercial'],
  ['new_development', 'New development'],
];

export function ValuationForm() {
  const [step, setStep] = useState(1);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState({ address: '', assetClass: 'residential', email: '' });

  function remember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setDraft({
      address: String(form.get('address') || ''),
      assetClass: String(form.get('assetClass') || 'residential'),
      email: String(form.get('email') || ''),
    });
    setStep(2);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get('consent') !== 'yes') {
      setStatus('Please agree to be contacted about this valuation.');
      return;
    }
    const local = draft.email.split('@')[0].replace(/[^A-Za-z]/g, '');
    const asset = draft.assetClass === 'farms_land' ? 'farm' : draft.assetClass === 'waterfront' ? 'recreational' : draft.assetClass === 'commercial' ? 'commercial' : 'residential';
    setPending(true);
    setStatus(null);
    try {
      const response = await fetch('/api/leads/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: local.length >= 2 ? local : 'Homeowner',
          email: draft.email,
          phone: form.get('phone'),
          propertyAddress: draft.address,
          message: 'Property type: ' + draft.assetClass + '. Timing: ' + String(form.get('timing') || 'not specified'),
          intent: 'sell',
          kind: 'walkthrough',
          asset,
          assetClass: 'seller',
          subject: 'Valuation request',
          sourcePage: '/home-valuation/',
          consent: true,
        }),
      });
      const data = await response.json();
      if (!response.ok || data.ok === false) {
        setStatus(data.error || 'The request was not saved. Call 519 473 9992.');
      } else {
        setStatus('Your valuation request was received. A PRIME specialist prepares your value within one business day.');
        setStep(3);
      }
    } catch {
      setStatus('The request was not saved. Call 519 473 9992 or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  if (step === 3) return <p className="notice" role="status">{status}</p>;

  return (
    <div className="valuation-steps" data-step={step}>
      <p className="asset-lead">A PRIME specialist prepares your value within one business day.</p>
      <p className="eyebrow">Step {step} of 2</p>
      {step === 1 ? (
        <form className="inquiry-form" onSubmit={remember}>
          <label className="field"><span>Address or rural parcel location</span><input name="address" required autoComplete="street-address" maxLength={240} /></label>
          <label className="field"><span>Property type</span>
            <select name="assetClass" defaultValue={draft.assetClass}>
              {TYPES.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" defaultValue={draft.email} maxLength={254} /></label>
          <button type="submit">Continue</button>
        </form>
      ) : (
        <form className="inquiry-form" onSubmit={submit}>
          <p>{draft.address}</p>
          <label className="field"><span>Phone</span><input name="phone" required autoComplete="tel" maxLength={40} /></label>
          <label className="field"><span>Timing</span>
            <select name="timing" defaultValue="1-3 months">
              <option>Ready now</option>
              <option>1-3 months</option>
              <option>3-6 months</option>
              <option>Just curious</option>
            </select>
          </label>
          <label className="check">
            <input name="consent" type="checkbox" value="yes" required />
            <span>I agree to be contacted about this valuation. PRIME will store it in Follow Up Boss and email info@primebrokerage.ca.</span>
          </label>
          <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Request my value'}</button>
          <button type="button" className="button secondary" onClick={() => setStep(1)}>Back</button>
        </form>
      )}
      {status ? <p role="alert">{status}</p> : null}
    </div>
  );
}
