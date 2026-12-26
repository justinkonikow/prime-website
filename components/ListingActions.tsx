'use client';

import { useEffect, useMemo, useState } from 'react';
import { businessDayChoices } from '../lib/call-times.mjs';
import { WEBSITE_PHONE_DISPLAY, WEBSITE_PHONE_TEL } from '../lib/site-config';
import { reportConfirmedLead } from './report-lead';
import { finishInquiry, inquiryFields } from './inquiry-fields';

type Specialist = { label: string; email: string; contact: string };
type Purpose = 'question' | 'showing';

const FAVOURITES = 'prime-favourites';

export function ListingActions({
  listingId,
  city,
  address,
  specialist,
}: {
  listingId: string;
  city: string;
  address: string;
  specialist: Specialist;
}) {
  const days = useMemo(() => businessDayChoices(new Date(), 6), []);
  const [saved, setSaved] = useState(false);
  const [purpose, setPurpose] = useState<Purpose>('showing');
  const [day, setDay] = useState(days[0]?.iso || '');
  const [time, setTime] = useState('Afternoon');
  const [showingStatus, setShowingStatus] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState('');

  useEffect(() => {
    try {
      const current = JSON.parse(localStorage.getItem(FAVOURITES) || '[]');
      setSaved(Array.isArray(current) && current.includes(listingId));
    } catch {
      setSaved(false);
    }
  }, [listingId]);

  function toggleFavourite() {
    try {
      const current = JSON.parse(localStorage.getItem(FAVOURITES) || '[]');
      const next = Array.isArray(current) ? current.filter((item: string) => item !== listingId) : [];
      if (!saved) next.push(listingId);
      localStorage.setItem(FAVOURITES, JSON.stringify(next.slice(0, 50)));
      setSaved(!saved);
      window.dispatchEvent(new Event('prime-favourites'));
    } catch {
      setSaved(false);
    }
  }

  async function shareListing() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: address || 'PRIME listing', url });
      else await navigator.clipboard.writeText(url);
      setShareNote('Listing link ready to share.');
    } catch {
      setShareNote('Copy the page address to share this listing.');
    }
  }

  async function send(kind: 'showing' | 'info', form: FormData) {
    if (form.get('consent') !== 'yes') return 'Please agree to be contacted about this inquiry.';
    const preferredTime = kind === 'showing' ? day + ' ' + time : '';
    const inquiryPath = kind === 'showing' ? 'tour' : 'listing_info';
    const formKey = 'listing:' + inquiryPath + ':' + listingId;
    const tracking = inquiryFields(formKey, {
      sourcePage: '/listings/',
      inquiry_path: inquiryPath,
      listingId,
      city,
      assetClass: 'residential',
      kind,
      intent: 'buy',
    });
    const response = await fetch('/api/leads/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: form.get('name'),
        email: form.get('email'),
        phone: form.get('phone'),
        message: form.get('message') || (kind === 'showing' ? 'Showing request' : ''),
        city,
        listingId,
        listingAddr: address,
        intent: 'buy',
        kind,
        asset: 'residential',
        assetClass: 'residential',
        replyMethod: form.get('replyMethod'),
        preferredTime,
        sourcePage: tracking.sourcePage,
        subject: kind === 'showing' ? 'Showing request' : 'Listing question',
        consent: true,
        inquiry_id: tracking.inquiry_id,
        first_discovery: tracking.first_discovery,
        current_inquiry: tracking.current_inquiry,
        campaign: tracking.campaign,
      }),
    });
    const data = await response.json();
    if (!response.ok || data.ok === false) return data.error || 'The request was not saved. Call 519-473-9992.';
    finishInquiry(formKey);
    reportConfirmedLead(data, { lead_type: kind === 'showing' ? 'showing' : 'listing_info', source_page: '/listings/', asset_class: 'residential', area: city, inquiry_path: inquiryPath, property_ref: listingId });
    return kind === 'showing'
      ? 'Request received. This is a requested time, not a confirmed booking. Reference ' + data.reference
      : 'Question received. Reference ' + data.reference;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending('showing');
    try { setShowingStatus(await send(purpose === 'showing' ? 'showing' : 'info', form)); }
    catch { setShowingStatus('The request was not saved. Call 519-473-9992.'); }
    finally { setPending(null); }
  }

  return (
    <aside className="listing-lead-card" data-lead-card="true" id="ask-about">
      <div className="listing-lead-tabs" data-lead-tabs="true" role="tablist" aria-label="Contact PRIME">
        <button type="button" role="tab" id="book-showing" aria-selected={purpose === 'showing'} onClick={() => setPurpose('showing')}>Book a Showing</button>
        <button type="button" role="tab" id="ask-question" aria-selected={purpose === 'question'} onClick={() => setPurpose('question')}>Ask a Question</button>
      </div>
      <p>{purpose === 'showing' ? 'A showing request is a preferred time, not a confirmed booking.' : 'Ask the PRIME team a question about this home.'}</p>
      <form className="inquiry-form listing-lead-form" onSubmit={onSubmit}>
        {purpose === 'showing' ? (
          <>
            <div className="day-strip" role="listbox" aria-label="Requested day">
              {days.map(item => (
                <button type="button" key={item.iso} aria-pressed={day === item.iso} onClick={() => setDay(item.iso)}>{item.short}</button>
              ))}
            </div>
            <div className="time-strip" role="listbox" aria-label="Preferred time">
              {['Morning', 'Afternoon', 'Evening'].map(item => (
                <button type="button" key={item} aria-pressed={time === item} onClick={() => setTime(item)}>{item}</button>
              ))}
            </div>
          </>
        ) : null}
        <label className="field"><span>Name</span><input name="name" required autoComplete="name" maxLength={160} /></label>
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
        <label className="field"><span>Phone</span><input name="phone" autoComplete="tel" maxLength={40} /></label>
        <label className="field"><span>Preferred reply</span>
          <select name="replyMethod" defaultValue="email">
            <option value="email">Email</option>
            <option value="phone">Phone</option>
            <option value="either">Either</option>
          </select>
        </label>
        <label className="field"><span>Note</span><textarea name="message" rows={3} maxLength={4000} /></label>
        <label className="check">
          <input name="consent" type="checkbox" value="yes" required />
          <span>Yes, PRIME Real Estate Brokerage may contact me about this request. I can unsubscribe at any time.</span>
        </label>
        <button type="submit" disabled={pending === 'showing'}>{purpose === 'showing' ? 'Request showing' : 'Send question'}</button>
      </form>
      {showingStatus ? <p role="status">{showingStatus}</p> : null}
      <div className="listing-lead-actions">
        <button type="button" onClick={toggleFavourite}>{saved ? 'Saved' : 'Save'}</button>
        <button type="button" onClick={shareListing}>Share</button>
      </div>
      {shareNote ? <p role="status">{shareNote}</p> : null}
      <div className="specialist-card">
        <div className="eyebrow">{specialist.label}</div>
        <h2>{specialist.contact}</h2>
        <p>Showing requests and questions go to the PRIME team.</p>
        <p><a href={'tel:' + WEBSITE_PHONE_TEL}>{WEBSITE_PHONE_DISPLAY}</a></p>
        <p><a href={'mailto:' + specialist.email}>{specialist.email}</a></p>
      </div>
    </aside>
  );
}
