'use client';

import { useState } from 'react';
import { reportConfirmedLead } from './report-lead';
import { finishInquiry, inquiryFields } from './inquiry-fields';

export function SalesRequest({ area, sourcePage }: { area: string; sourcePage: string }) {
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const heading = 'Ask for recent ' + area + ' sales';

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get('consent') !== 'yes') {
      setStatus('Please agree to be contacted about this request.');
      return;
    }
    setPending(true);
    setStatus(null);
    const formKey = 'sales:' + sourcePage;
    const tracking = inquiryFields(formKey, { sourcePage, inquiry_path: 'listing_info', city: area, assetClass: 'residential', kind: 'info' });
    try {
      const response = await fetch('/api/leads/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          city: area,
          message: 'Please share recent ' + area + ' sales. Do not include sold records on the website.',
          intent: 'general',
          kind: 'info',
          asset: 'residential',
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
        reportConfirmedLead(data, { lead_type: 'sales', source_page: sourcePage, asset_class: 'residential', area, inquiry_path: 'listing_info' });
      }
      setStatus(!response.ok || data.ok === false
        ? (data.error || 'The request was not saved. Call 519-473-9992.')
        : 'Thank you. The PRIME team has your request. Reference ' + data.reference);
    } catch {
      setStatus('The request was not saved. Call 519-473-9992 or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="inquiry-form" id="recent-sales" onSubmit={onSubmit}>
      <h2>{heading}</h2>
      <p>Tell the PRIME team the area. Recent sales stay off this page.</p>
      <label className="field"><span>Name</span><input name="name" required autoComplete="name" maxLength={160} /></label>
      <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
      <label className="check">
        <input name="consent" type="checkbox" value="yes" required />
        <span>I agree to be contacted about this request.</span>
      </label>
      <button type="submit" disabled={pending}>{pending ? 'Sending…' : heading}</button>
      {status ? <p role="status">{status}</p> : null}
    </form>
  );
}
