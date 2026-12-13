'use client';

import { useState } from 'react';

const TYPES = [
  ['residential', 'Residential'],
  ['waterfront', 'Waterfront'],
  ['farms_land', 'Farm and land'],
  ['commercial', 'Commercial'],
  ['recreational', 'Recreational'],
];

const PLACES = ['London', 'Byron', 'Grand Bend', 'Bayfield', 'Exeter', 'Lambton Shores', 'Bluewater', 'Goderich', 'South Huron', 'St. Thomas', 'Sarnia', 'Lucan', 'Ilderton', 'Woodstock', 'Port Stanley', 'Huron County', 'Southwestern Ontario'];

const TYPE_ALIASES: Record<string, string> = {
  residential: 'residential',
  home: 'residential',
  homes: 'residential',
  waterfront: 'waterfront',
  recreational: 'recreational',
  recreation: 'recreational',
  commercial: 'commercial',
  farm: 'farms_land',
  farms: 'farms_land',
  farms_land: 'farms_land',
  land: 'farms_land',
};

export function valuationType(value?: string) {
  const key = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  return TYPE_ALIASES[key] || 'residential';
}

function ReplyPromise() {
  return (
    <div className="reply-promise">
      <p>A PRIME specialist replies within one business day.</p>
      <p>Prefer to talk now? <a className="button" href="tel:+15194739992">Call 519 473 9992</a></p>
    </div>
  );
}

export function ValuationForm({
  initialType = 'residential',
  initialArea = '',
  showAgreement = false,
  intro = true,
  sourcePage = '/home-valuation/',
  preview = '',
}: {
  initialType?: string;
  initialArea?: string;
  showAgreement?: boolean;
  intro?: boolean;
  sourcePage?: string;
  preview?: '' | 'contact' | 'thanks';
}) {
  const starting = valuationType(initialType);
  const [step, setStep] = useState(preview === 'thanks' ? 3 : preview === 'contact' ? 2 : 1);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [rural, setRural] = useState(false);
  const [address, setAddress] = useState('');
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [draft, setDraft] = useState({
    address: preview === 'contact' ? 'Sample property, Southwestern Ontario' : '',
    assetClass: starting,
    email: preview === 'contact' ? 'name@example.com' : '',
    area: initialArea,
  });
  const query = address.trim().toLowerCase();
  const suggestions = query.length >= 2
    ? PLACES.filter(place => place.toLowerCase().includes(query)).slice(0, 6)
    : [];

  function remember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const lot = String(form.get('lot') || '').trim();
    const concession = String(form.get('concession') || '').trim();
    const township = String(form.get('township') || '').trim();
    const street = String(form.get('address') || address).trim();
    const nextAddress = rural
      ? ['Lot ' + lot, concession ? 'Concession ' + concession : '', township].filter(Boolean).join(', ')
      : street;
    const next = {
      address: nextAddress,
      assetClass: String(form.get('assetClass') || starting),
      email: String(form.get('email') || ''),
      area: String(form.get('area') || initialArea),
    };
    setDraft(next);
    if (!preview) {
      fetch('/api/measure/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          type: 'valuation_start',
          sourcePage,
          area: next.area,
          assetClass: next.assetClass,
        }),
      }).catch(() => {});
    }
    setStep(2);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview) {
      setStep(3);
      return;
    }
    const form = new FormData(event.currentTarget);
    if (form.get('consent') !== 'yes') {
      setStatus('Please agree to be contacted about this valuation.');
      return;
    }
    const local = draft.email.split('@')[0].replace(/[^A-Za-z]/g, '');
    const asset = draft.assetClass === 'farms_land' ? 'farm' : draft.assetClass === 'commercial' ? 'commercial' : draft.assetClass === 'waterfront' || draft.assetClass === 'recreational' ? 'recreational' : 'residential';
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
          city: draft.area,
          message: 'Property type: ' + draft.assetClass + '. Area: ' + (draft.area || 'not specified') + '. Timing: ' + String(form.get('timing') || 'not specified'),
          intent: 'sell',
          kind: 'walkthrough',
          asset,
          assetClass: 'seller',
          subject: 'Valuation request',
          sourcePage,
          consent: true,
        }),
      });
      const data = await response.json();
      if (!response.ok || data.ok === false) {
        setStatus(data.error || 'The request was not saved. Call 519 473 9992.');
      } else {
        setStatus('Your valuation request was received. A PRIME specialist replies within one business day.');
        setStep(3);
      }
    } catch {
      setStatus('The request was not saved. Call 519 473 9992 or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  if (step === 3) {
    return (
      <div className="thank-you" role="status" data-valuation-preview={preview || undefined}>
        <p>Thanks. A PRIME specialist replies within one business day.</p>
        <p>Prefer to talk now?</p>
        <p><a className="button" href="tel:+15194739992">Call 519 473 9992</a></p>
      </div>
    );
  }

  return (
    <div className="valuation-steps" data-step={step} data-valuation-preview={preview || undefined}>
      {intro ? (
        <div className="value-block">
          <h2>What a value request includes</h2>
          <ul className="what-you-get">
            <li>A look at the property and the class it belongs to.</li>
            <li>A follow-up from a PRIME specialist within one business day.</li>
            <li>A next step you can use, whether you are selling now or later.</li>
          </ul>
        </div>
      ) : null}
      <p className="asset-lead">A PRIME specialist prepares your value within one business day.</p>
      <div className="step-progress" aria-label={'Step ' + step + ' of 2'}>
        <span className={step > 1 ? 'is-done' : 'is-current'}>1. Property</span>
        <span className={step === 2 ? 'is-current' : ''}>2. Contact</span>
      </div>
      <p className="eyebrow">Step {step} of 2</p>
      {step === 1 ? (
        <form className="inquiry-form" onSubmit={remember}>
          <label className="check">
            <input type="checkbox" checked={rural} onChange={event => setRural(event.target.checked)} />
            <span>This is a rural parcel, lot, or concession</span>
          </label>
          {rural ? (
            <>
              <label className="field"><span>Lot</span><input name="lot" required maxLength={40} /></label>
              <label className="field"><span>Concession</span><input name="concession" required maxLength={40} /></label>
              <label className="field"><span>Township</span><input name="township" required maxLength={80} /></label>
            </>
          ) : (
            <div className="address-suggest">
              <label className="field"><span>Address</span>
                <input
                  name="address"
                  required
                  autoComplete="street-address"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={suggestOpen && suggestions.length > 0}
                  aria-controls="address-suggestions"
                  value={address}
                  maxLength={240}
                  placeholder="Start typing a street or community"
                  onChange={event => { setAddress(event.target.value); setSuggestOpen(true); }}
                  onFocus={() => setSuggestOpen(true)}
                />
              </label>
              {suggestOpen && suggestions.length ? (
                <ul id="address-suggestions" role="listbox">
                  {suggestions.map(place => (
                    <li key={place}>
                      <button type="button" role="option" onClick={() => { setAddress(place); setSuggestOpen(false); }}>{place}</button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}
          <label className="field"><span>Area</span>
            <input name="area" defaultValue={draft.area} maxLength={120} />
          </label>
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
          <ReplyPromise />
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
            <input name="consent" type="checkbox" value="yes" required={preview === ''} />
            <span>I agree to be contacted about this valuation. The PRIME team will follow up by email.</span>
          </label>
          {showAgreement ? <p className="representation-note">An inquiry does not create a representation agreement.</p> : null}
          <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Request my value'}</button>
          <button type="button" className="button secondary" onClick={() => setStep(1)}>Back</button>
        </form>
      )}
      {status ? <p role="alert">{status}</p> : null}
    </div>
  );
}
