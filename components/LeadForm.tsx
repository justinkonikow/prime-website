'use client';

import { useState } from 'react';
import { reportConfirmedLead, reportNamedEvent } from './report-lead';
import { finishInquiry, inquiryFields } from './inquiry-fields';
import { phoneError } from '../lib/phone.mjs';

type Props = {
  sourcePage: string;
  intent?: string;
  agentEmail?: string;
  subject?: string;
  kind?: string;
  asset?: string;
  recruitingLabel?: string;
  submitLabel?: string;
  nextStep?: string;
  variant?: 'contact' | 'referral';
};

export function LeadForm({
  sourcePage,
  intent = 'general',
  agentEmail,
  subject = 'Website inquiry',
  kind = 'contact',
  asset = 'residential',
  recruitingLabel = 'Joining the team',
  submitLabel = 'Send to PRIME',
  nextStep = 'A PRIME specialist reviews your request and follows up within one business day.',
  variant = 'contact',
}: Props) {
  const referral = variant === 'referral';
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phoneIssue = phoneError(form.get('phone'), { required: referral });
    if (phoneIssue) {
      setStatus(phoneIssue);
      return;
    }
    if (form.get('consent') !== 'yes') {
      setStatus('Please agree to be contacted about this inquiry.');
      return;
    }
    setPending(true);
    setStatus(null);
    const formKey = 'contact:' + sourcePage;
    const tracking = inquiryFields(formKey, {
      sourcePage,
      inquiry_path: String(form.get('intent') || intent) === 'buy' || sourcePage.startsWith('/buyers') ? 'buyer' : 'contact',
      city: String(form.get('city') || ''),
      assetClass: asset,
      kind,
      intent: String(form.get('intent') || intent),
    });
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          phone: form.get('phone'),
          message: form.get('message'),
          city: form.get('city'),
          intent: form.get('intent'),
          timeline: form.get('timeline') || undefined,
          subject,
          kind,
          agentEmail,
          sourcePage: tracking.sourcePage,
          asset,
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
        if (kind === 'recruiting') reportNamedEvent('agent_recruiting', { source_page: sourcePage.split('?')[0] });
        reportConfirmedLead(data, { lead_type: kind || 'contact', source_page: sourcePage, asset_class: asset, area: String(form.get('city') || ''), inquiry_path: tracking.current_inquiry?.inquiry_path });
      }
      if (!response.ok || data.ok === false) {
        setStatus(data.error || 'Your inquiry could not be saved. Please call 519-473-9992.');
      } else if (data.testOnly) {
        setStatus('This preview saved the inquiry locally. Nothing was sent to the PRIME inbox. Reference ' + data.reference);
      } else if (data.queued) {
        setStatus('Your inquiry is saved and awaiting delivery. If it is urgent, call 519-473-9992. Reference ' + data.reference);
      } else {
        setStatus('Thank you. The PRIME team has your inquiry. Reference ' + data.reference);
      }
    } catch {
      setStatus('Your inquiry could not be saved. Please call 519-473-9992 or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="inquiry-form" onSubmit={onSubmit}>
      <label className="field"><span>Name</span><input name="name" required autoComplete="name" maxLength={160} /></label>
      <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
      <label className="field"><span>{referral ? 'Phone' : 'Phone (optional)'}</span><input name="phone" type="tel" required={referral} autoComplete="tel" maxLength={40} inputMode="tel" /></label>
      {referral ? (
        <>
          <label className="field"><span>Destination City/Province/Country</span><input name="city" required placeholder="e.g. Calgary, Alberta, Canada" maxLength={120} /></label>
          <label className="field"><span>Buying, selling, or both</span>
            <select name="intent" defaultValue={intent === 'general' ? 'buy' : intent}>
              <option value="buy">Buying</option>
              <option value="sell">Selling</option>
              <option value="both">Both</option>
            </select>
          </label>
          <label className="field"><span>Timeline</span>
            <select name="timeline" defaultValue="0-3" required>
              <option value="0-3">Within 3 months</option>
              <option value="3-12">In 3 to 12 months</option>
              <option value="curious">Just exploring</option>
            </select>
          </label>
          <label className="field"><span>Notes</span><textarea name="message" rows={4} maxLength={4000} placeholder="Tell us your goals, including whether you also have an Ontario property to sell." /></label>
        </>
      ) : (
        <>
          <label className="field"><span>I am interested in</span>
            <select name="intent" defaultValue={intent}>
              <option value="buy">Buying</option>
              <option value="sell">Selling</option>
              <option value="rent">Renting</option>
              <option value="invest">Investing</option>
              <option value="recruiting">{recruitingLabel}</option>
              {intent === 'recruiting' ? null : <option value="general">A general question</option>}
            </select>
          </label>
          <label className="field"><span>Area</span><input name="city" placeholder="Town, city or area" maxLength={120} /></label>
          <label className="field"><span>Message</span><textarea name="message" rows={5} maxLength={4000} /></label>
        </>
      )}
      <label className="check">
        <input name="consent" type="checkbox" value="yes" required />
        <span>I agree to be contacted about this inquiry. The PRIME team will follow up by email. This is not a newsletter signup.</span>
      </label>
      <p className="representation-note">An inquiry does not create a representation agreement.</p>
      <button type="submit" disabled={pending}>{pending ? 'Sending…' : submitLabel}</button>
      <p className="what-next">{nextStep}</p>
      {status && <p className="notice" role="status">{status}</p>}
    </form>
  );
}
