'use client';

import { FormEvent, useState } from 'react';
import { reportConfirmedLead } from './report-lead';
import { finishInquiry, inquiryFields } from './inquiry-fields';

const PREFERENCES = [
  ['as_they_come', 'As they come up'],
  ['weekly_summary', 'Weekly summary'],
  ['call_me', 'Just call me'],
] as const;

function sentence(value: string) {
  return String(value || '').replace(/\.+$/g, '').trim();
}

function readablePlace(value: string) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  return raw.split(/[-_\s]+/).filter(Boolean).map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()).join(' ');
}

export function SaveSearch({
  sourcePage,
  alertKind = 'saved_search',
  assetClass = 'residential',
  area = '',
  criteria = '',
  listingId = '',
  listingAddr = '',
  buttonLabel = 'Ask PRIME to watch this',
  heading = 'Ask PRIME to watch this search',
  open = false,
  inline = false,
  compact = false,
}: {
  sourcePage: string;
  alertKind?: string;
  assetClass?: string;
  area?: string;
  criteria?: string;
  listingId?: string;
  listingAddr?: string;
  buttonLabel?: string;
  heading?: string;
  open?: boolean;
  inline?: boolean;
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(open || inline);
  const [status, setStatus] = useState('');
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const [place, setPlace] = useState(readablePlace(area));
  const cover = sentence(criteria);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (data.get('company')) return;
    setPending(true);
    setStatus('');
    const minPrice = String(data.get('minPrice') || '').trim();
    const maxPrice = String(data.get('maxPrice') || '').trim();
    const beds = String(data.get('beds') || '').trim();
    const acreage = String(data.get('acreage') || '').trim();
    const extras = [
      minPrice || maxPrice ? 'Price ' + (minPrice || 'any') + ' to ' + (maxPrice || 'any') : '',
      beds ? beds + ' bedrooms' : '',
      acreage ? acreage + ' acres' : '',
    ].filter(Boolean);
    const lookingFor = String(data.get('lookingFor') || '').trim();
    const message = [cover, lookingFor, ...extras].filter(Boolean).join('. ');
    const formKey = 'saved_search:' + sourcePage;
    const tracking = inquiryFields(formKey, {
      sourcePage,
      inquiry_path: 'saved_search',
      listingId,
      city: place || readablePlace(area),
      assetClass,
      kind: 'alert',
      intent: 'buy',
    });
    const response = await fetch('/api/alerts/', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        name: data.get('name'),
        email: data.get('email'),
        city: place || readablePlace(area),
        message,
        frequency: data.get('frequency'),
        minPrice,
        maxPrice,
        beds,
        acreage,
        assetClass,
        alertKind,
        listingId,
        listingAddr,
        sourcePage: tracking.sourcePage,
        intent: 'buy',
        consent: data.get('consent') === 'yes',
        inquiry_id: tracking.inquiry_id,
        first_discovery: tracking.first_discovery,
        current_inquiry: tracking.current_inquiry,
        campaign: tracking.campaign,
      }),
    });
    const body = await response.json().catch(() => ({}));
    setPending(false);
    if (response.ok && body.ok) {
      finishInquiry(formKey);
      if (body.followUpBoss !== false) reportConfirmedLead(body, { lead_type: 'watch', source_page: sourcePage, asset_class: assetClass, area, inquiry_path: 'saved_search' });
      setDone(true);
      return;
    }
    setStatus(body.error || 'PRIME could not save that request. Call 519-473-9992.');
  }

  if (done) {
    return (
      <div className="thank-you" role="status">
        <p>Thanks. A local PRIME advisor will watch the market and send matches tailored to you.</p>
        <p>You can expect a reply within one business day.</p>
        <p><a className="button" href="tel:+15194739992">Call 519-473-9992</a></p>
      </div>
    );
  }

  if (!expanded) {
    return <button type="button" onClick={() => setExpanded(true)}>{buttonLabel}</button>;
  }

  return (
    <form className="lead-form alert-form" onSubmit={submit}>
      {heading ? <h2>{heading}</h2> : null}
      {compact ? null : cover ? <p>This request covers {cover}.</p> : <p>Name the area and how PRIME should follow up.</p>}
      <input className="sr-only" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <label>{compact ? 'Name' : 'First name'}<input name="name" required autoComplete={compact ? 'name' : 'given-name'} minLength={2} maxLength={80} /></label>
      <label>Email<input type="email" name="email" required autoComplete="email" /></label>
      {compact ? (
        <label>Target area or budget
          <input name="area" value={place} onChange={event => setPlace(event.target.value)} autoComplete="address-level2" maxLength={120} placeholder="London, or up to $750,000" />
        </label>
      ) : (
        <label>Area or neighbourhood
          <input name="area" value={place} onChange={event => setPlace(event.target.value)} autoComplete="address-level2" maxLength={120} />
        </label>
      )}
      {compact ? (
        <label>What you&apos;re looking for
          <textarea name="lookingFor" rows={3} maxLength={400} placeholder="Home, cottage, farm, or commercial search" />
        </label>
      ) : (
        <>
          <div className="alert-optional">
            <label>Minimum price<input name="minPrice" inputMode="numeric" autoComplete="off" /></label>
            <label>Maximum price<input name="maxPrice" inputMode="numeric" autoComplete="off" /></label>
            <label>Bedrooms<input name="beds" inputMode="numeric" autoComplete="off" /></label>
            <label>Acreage<input name="acreage" inputMode="decimal" autoComplete="off" /></label>
          </div>
          <label>How should PRIME follow up?
            <select name="frequency" defaultValue="as_they_come">
              {PREFERENCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </>
      )}
      <label className="check">
        <input type="checkbox" name="consent" value="yes" required />
        <span>Yes, PRIME Real Estate Brokerage may contact me about this request. I can unsubscribe at any time.</span>
      </label>
      <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Ask PRIME to watch this'}</button>
      <p className="what-next">A PRIME specialist reviews your request and follows up within one business day.</p>
      {status ? <p role="status">{status}</p> : null}
    </form>
  );
}
