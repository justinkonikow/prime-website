'use client';

import { useEffect, useState } from 'react';
import { reportConfirmedLead } from './report-lead';

type Specialist = { label: string; email: string; contact: string };

const FAVOURITES = 'prime-favourites';

function days() {
  const list = [];
  const start = new Date();
  for (let index = 1; index <= 10; index += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const iso = date.getFullYear() + '-' + month + '-' + day;
    const label = date.toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
    list.push({ iso, label });
  }
  return list;
}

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
  const [saved, setSaved] = useState(false);
  const [day, setDay] = useState(days()[0]?.iso || '');
  const [showingStatus, setShowingStatus] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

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
    } catch {
      setSaved(false);
    }
  }

  async function send(kind: 'showing' | 'info' | 'alert', form: FormData) {
    if (form.get('consent') !== 'yes') return 'Please agree to be contacted about this inquiry.';
    const preferredTime = kind === 'showing' ? day + ' ' + String(form.get('time') || '') : '';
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
        sourcePage: '/listings/',
        subject: kind === 'showing' ? 'Showing request' : kind === 'alert' ? 'Ask PRIME to watch this' : 'Listing question',
        consent: true,
      }),
    });
    const data = await response.json();
    if (!response.ok || data.ok === false) return data.error || 'The request was not saved. Call 519 473 9992.';
    if (kind === 'showing') reportConfirmedLead(data, { lead_type: 'showing', source_page: '/listings/', asset_class: 'residential', area: city });
    return kind === 'showing'
      ? 'Request received. This is a requested time, not a confirmed booking. Reference ' + data.reference
      : 'Question received. Reference ' + data.reference;
  }

  async function onShowing(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const purpose = String(form.get('purpose') || 'question');
    const kind = purpose === 'showing' ? 'showing' : purpose === 'watch' ? 'alert' : 'info';
    if (purpose === 'watch') form.set('message', String(form.get('message') || '') + ' Ask PRIME to watch this. Do not send automated listing emails.');
    setPending('showing');
    try { setShowingStatus(await send(kind, form)); }
    catch { setShowingStatus('The request was not saved. Call 519 473 9992.'); }
    finally { setPending(null); }
  }

  return (
    <div className="listing-actions">
      <section className="specialist-card">
        <div className="eyebrow">{specialist.label}</div>
        <h2>{specialist.contact}</h2>
        <p>Showing requests and questions go to the PRIME team.</p>
        <p><a href={'mailto:' + specialist.email}>{specialist.email}</a></p>
        <p><a href="/our-team/">Meet the team</a></p>
      </section>
      <section>
        <h2 id="ask-about">Ask about this home</h2>
        <p>One request covers a question, a showing, or asking PRIME to watch this property. Nothing here sends automated listing emails. Book a showing is a request, not a confirmed booking.</p>
        <div className="day-strip" role="listbox" aria-label="Requested day">
          {days().map(item => (
            <button type="button" key={item.iso} aria-pressed={day === item.iso} onClick={() => setDay(item.iso)}>{item.label}</button>
          ))}
        </div>
        <form className="inquiry-form" onSubmit={onShowing}>
          <label className="field"><span>What do you need?</span>
            <select name="purpose" defaultValue="question">
              <option value="question">Ask a question</option>
              <option value="showing">Book a showing</option>
              <option value="watch">Ask PRIME to watch this</option>
            </select>
          </label>
          <label className="field"><span>Requested time, if you want a showing</span>
            <select name="time" defaultValue="Morning">
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Evening</option>
            </select>
          </label>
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
          <button type="submit" disabled={pending === 'showing'}>Send to PRIME</button>
        </form>
        {showingStatus ? <p role="status">{showingStatus}</p> : null}
        <button type="button" onClick={toggleFavourite}>{saved ? 'Saved on this device' : 'Save on this device'}</button>
      </section>
    </div>
  );
}
