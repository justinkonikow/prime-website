'use client';

import { useState } from 'react';
import { reportConfirmedLead } from './report-lead';
import { finishInquiry, inquiryFields } from './inquiry-fields';

export function SpecialistInquiry({
  sourcePage,
  assetClass,
  heading,
  area = '',
  showAgreement = false,
  watchOffer = false,
  watchLabel = 'Ask PRIME to watch this',
  criteria = '',
  submitLabel = 'Send',
  extraFields = [],
}: {
  sourcePage: string;
  assetClass: string;
  heading: string;
  area?: string;
  showAgreement?: boolean;
  watchOffer?: boolean;
  watchLabel?: string;
  criteria?: string;
  submitLabel?: string;
  extraFields?: { name: string; label: string }[];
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
    const formKey = 'specialist:' + sourcePage;
    const tracking = inquiryFields(formKey, {
      sourcePage,
      inquiry_path: form.get('watch') === 'yes' ? 'saved_search' : 'listing_info',
      city: area,
      assetClass,
      kind: form.get('watch') === 'yes' ? 'alert' : 'info',
    });
    try {
      const response = await fetch('/api/leads/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          message: String(form.get('message') || '') + extraFields.map(field => form.get(field.name) ? ' ' + field.label + ': ' + String(form.get(field.name)) : '').join('') + (form.get('watch') === 'yes' ? ' ' + watchLabel + '. A person emails you. Do not send automated listing emails. ' + criteria : ''),
          city: area,
          intent: 'general',
          kind: form.get('watch') === 'yes' ? 'alert' : 'info',
          asset: assetClass === 'farms_land' ? 'farm' : assetClass === 'waterfront' ? 'recreational' : assetClass === 'commercial' ? 'commercial' : 'residential',
          assetClass,
          sourcePage: tracking.sourcePage,
          subject: heading,
          consent: true,
          inquiry_id: tracking.inquiry_id,
          first_discovery: tracking.first_discovery,
          current_inquiry: tracking.current_inquiry,
          campaign: tracking.campaign,
        }),
      });
      const data = await response.json();
      if (response.ok && data.ok !== false) {
        finishInquiry(formKey);
        reportConfirmedLead(data, { lead_type: 'specialist', source_page: sourcePage, asset_class: assetClass, area, inquiry_path: tracking.current_inquiry?.inquiry_path });
      }
      setStatus(!response.ok || data.ok === false
        ? (data.error || 'The inquiry was not saved. Call 519-473-9992.')
        : 'Thank you. The PRIME team has your question. Reference ' + data.reference);
    } catch {
      setStatus('The inquiry was not saved. Call 519-473-9992 or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="inquiry-form" onSubmit={onSubmit}>
      <h2>{heading}</h2>
      <p>Three details are enough. The PRIME team follows up by email.</p>
      <label className="field"><span>Name</span><input name="name" required autoComplete="name" maxLength={160} /></label>
      <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
      {extraFields.map(field => (
        <label className="field" key={field.name}><span>{field.label}</span><input name={field.name} maxLength={160} /></label>
      ))}
      <label className="field"><span>What do you need?</span><textarea name="message" required rows={4} maxLength={4000} /></label>
      <label className="check">
        <input name="consent" type="checkbox" value="yes" required />
        <span>Yes, PRIME Real Estate Brokerage may contact me about this request. I can unsubscribe at any time.</span>
      </label>
      {watchOffer ? (
        <label className="check">
          <input name="watch" type="checkbox" value="yes" />
          <span>Also tell me about new listings here (a person emails you)</span>
        </label>
      ) : null}
      {showAgreement ? <p className="representation-note">An inquiry does not create a representation agreement.</p> : null}
      <button type="submit" disabled={pending}>{pending ? 'Sending…' : submitLabel}</button>
      <p className="what-next">A PRIME specialist reviews your request and follows up within one business day.</p>
      {status ? <p role="status">{status}</p> : null}
    </form>
  );
}
