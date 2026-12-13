'use client';

import { useState } from 'react';

type Props = {
  sourcePage: string;
  alertKind?: 'saved_search' | 'watch_property' | 'market_update';
  assetClass?: string;
  area?: string;
  criteria?: string;
  listingId?: string;
  listingAddr?: string;
  open?: boolean;
  buttonLabel?: string;
  inline?: boolean;
  heading?: string;
};

export function SaveSearch({
  sourcePage,
  alertKind = 'saved_search',
  assetClass = 'residential',
  area = '',
  criteria = '',
  listingId = '',
  listingAddr = '',
  open = false,
  buttonLabel = 'Save this search',
  inline = false,
  heading = '',
}: Props) {
  const [visible, setVisible] = useState(open);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const title = alertKind === 'watch_property' ? 'Watch this property' : alertKind === 'market_update' ? 'Free market update' : 'Save this search';

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get('consent') !== 'yes') {
      setStatus('Please agree to be contacted about this alert.');
      return;
    }
    setPending(true);
    setStatus(null);
    try {
      const response = await fetch('/api/alerts/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          city: form.get('city') || area,
          message: [
            String(form.get('criteria') || criteria || ''),
            form.get('minPrice') || form.get('maxPrice') ? 'Price: ' + (form.get('minPrice') || 'any') + ' to ' + (form.get('maxPrice') || 'any') : '',
            form.get('beds') ? 'Bedrooms: ' + String(form.get('beds')) : '',
            form.get('acreage') ? 'Acreage: ' + String(form.get('acreage')) : '',
          ].filter(Boolean).join('. '),
          frequency: form.get('frequency'),
          assetClass: form.get('assetClass') || assetClass,
          alertKind,
          listingId,
          listingAddr,
          sourcePage,
          intent: 'buy',
          consent: true,
        }),
      });
      const data = await response.json();
      if (!response.ok || data.ok === false) {
        setStatus(data.error || 'The alert was not saved. Call 519 473 9992.');
      } else {
        const delivery = data.emailed
          ? ' A confirmation email was sent. Recurring listing emails are not sent yet.'
          : ' Recurring listing emails are not sent yet.';
        setStatus('Saved. The PRIME team has this alert.' + delivery);
      }
    } catch {
      setStatus('The alert was not saved. Call 519 473 9992 or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  const form = (
          <form className="inquiry-form" onSubmit={onSubmit}>
            <div className="eyebrow">Email only · no account</div>
            <h2 id="save-search-title">{heading || title}</h2>
            <p>Leave your email. The PRIME team watches this with you. No account is required.</p>
            <p className="alert-covers">This alert covers {criteria || area || 'the area on this page'}.</p>
            <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
            <input type="hidden" name="city" value={area} />
            <input type="hidden" name="criteria" value={criteria} />
            <div className="alert-optional">
              <label className="field"><span>Minimum price, optional</span><input name="minPrice" inputMode="numeric" maxLength={12} /></label>
              <label className="field"><span>Maximum price, optional</span><input name="maxPrice" inputMode="numeric" maxLength={12} /></label>
              {assetClass === 'farms_land' || assetClass === 'farm' ? (
                <label className="field"><span>Acreage, optional</span><input name="acreage" inputMode="decimal" maxLength={12} /></label>
              ) : (
                <label className="field"><span>Bedrooms, optional</span><input name="beds" inputMode="numeric" maxLength={2} /></label>
              )}
            </div>
            <label className="field"><span>Frequency</span>
              <select name="frequency" defaultValue="weekly">
                <option value="instant">Instantly</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </label>
            <input type="hidden" name="assetClass" value={assetClass} />
            <label className="check">
              <input name="consent" type="checkbox" value="yes" required />
              <span>I agree to be contacted about this alert.</span>
            </label>
            <button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save alert'}</button>
            {inline || open ? null : <button type="button" className="button secondary" onClick={() => setVisible(false)}>Close</button>}
          </form>
  );

  if (inline) {
    return (
      <div className="save-search">
        {form}
        {status ? <p role="status">{status}</p> : null}
      </div>
    );
  }

  return (
    <div className="save-search">
      {visible ? null : <button type="button" onClick={() => setVisible(true)}>{buttonLabel}</button>}
      {visible ? (
        <dialog className="lead-modal" open aria-labelledby="save-search-title">
          {form}
          {status ? <p role="status">{status}</p> : null}
        </dialog>
      ) : null}
    </div>
  );
}
