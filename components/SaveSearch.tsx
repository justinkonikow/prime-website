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
          message: form.get('criteria'),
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
          : ' It is stored for Follow Up Boss. Recurring listing emails are not sent yet.';
        setStatus('Saved. ' + (data.specialist ? data.specialist + ' is the contact.' : '') + delivery);
      }
    } catch {
      setStatus('The alert was not saved. Call 519 473 9992 or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="save-search">
      {visible ? null : <button type="button" onClick={() => setVisible(true)}>{buttonLabel}</button>}
      {visible ? (
        <dialog className="lead-modal" open aria-labelledby="save-search-title">
          <form className="inquiry-form" onSubmit={onSubmit}>
            <div className="eyebrow">Email only · no account</div>
            <h2 id="save-search-title">{title}</h2>
            <p>Tell us what the alert covers and how often you want it. This does not create an account or a representation agreement.</p>
            <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
            <label className="field"><span>Area</span><input name="city" defaultValue={area} maxLength={120} /></label>
            <label className="field"><span>What this alert covers</span><textarea name="criteria" required rows={4} maxLength={4000} defaultValue={criteria} /></label>
            <label className="field"><span>Frequency</span>
              <select name="frequency" defaultValue="weekly">
                <option value="instant">As soon as we can review it</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </label>
            <input type="hidden" name="assetClass" value={assetClass} />
            <label className="check">
              <input name="consent" type="checkbox" value="yes" required />
              <span>I agree to be contacted about this alert. PRIME will store it and route it to Follow Up Boss.</span>
            </label>
            <button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save alert'}</button>
            {open ? null : <button type="button" className="button secondary" onClick={() => setVisible(false)}>Close</button>}
          </form>
          {status ? <p role="status">{status}</p> : null}
        </dialog>
      ) : null}
    </div>
  );
}
