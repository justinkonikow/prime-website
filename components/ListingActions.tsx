'use client';

import { useEffect, useState } from 'react';
import { SaveSearch } from './SaveSearch';

type Specialist = { name: string; email: string; slug: string; placeholder: boolean };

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
  const [questionStatus, setQuestionStatus] = useState<string | null>(null);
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

  async function send(kind: 'showing' | 'info', form: FormData) {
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
        subject: kind === 'showing' ? 'Showing request' : 'Listing question',
        consent: true,
      }),
    });
    const data = await response.json();
    if (!response.ok || data.ok === false) return data.error || 'The request was not saved. Call 519 473 9992.';
    return kind === 'showing'
      ? 'Request received. This is a requested time, not a confirmed booking. Reference ' + data.reference
      : 'Question received. Reference ' + data.reference;
  }

  async function onShowing(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending('showing');
    try { setShowingStatus(await send('showing', new FormData(event.currentTarget))); }
    catch { setShowingStatus('The request was not saved. Call 519 473 9992.'); }
    finally { setPending(null); }
  }

  async function onQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending('question');
    try { setQuestionStatus(await send('info', new FormData(event.currentTarget))); }
    catch { setQuestionStatus('The question was not saved. Call 519 473 9992.'); }
    finally { setPending(null); }
  }

  return (
    <div className="listing-actions">
      <section className="specialist-card">
        <div className="eyebrow">Your specialist</div>
        <h2>{specialist.name}</h2>
        {specialist.placeholder ? <p>This class is waiting on an owner from Justin. {specialist.name} is the backup contact.</p> : <p>Assigned from the PRIME routing table for this property class.</p>}
        <p><a href={'mailto:' + specialist.email}>{specialist.email}</a></p>
        <p><a href={'/agents/' + specialist.slug + '/'}>View profile</a></p>
      </section>
      <section>
        <h2>Book a showing</h2>
        <p>Pick a day and a time. PRIME treats this as a request, not a confirmed booking.</p>
        <div className="day-strip" role="listbox" aria-label="Requested day">
          {days().map(item => (
            <button type="button" key={item.iso} aria-pressed={day === item.iso} onClick={() => setDay(item.iso)}>{item.label}</button>
          ))}
        </div>
        <form className="inquiry-form" onSubmit={onShowing}>
          <label className="field"><span>Requested time</span>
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
            <span>I agree to be contacted about this showing request.</span>
          </label>
          <button type="submit" disabled={pending === 'showing'}>Request this time</button>
        </form>
        {showingStatus ? <p role="status">{showingStatus}</p> : null}
      </section>
      <section>
        <h2>Ask a question</h2>
        <form className="inquiry-form" onSubmit={onQuestion}>
          <label className="field"><span>Name</span><input name="name" required autoComplete="name" maxLength={160} /></label>
          <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
          <label className="field"><span>Question</span><textarea name="message" required rows={4} maxLength={4000} /></label>
          <label className="field"><span>Preferred reply</span>
            <select name="replyMethod" defaultValue="email">
              <option value="email">Email</option>
              <option value="phone">Phone</option>
              <option value="either">Either</option>
            </select>
          </label>
          <label className="check">
            <input name="consent" type="checkbox" value="yes" required />
            <span>I agree to be contacted about this question.</span>
          </label>
          <button type="submit" disabled={pending === 'question'}>Send question</button>
        </form>
        {questionStatus ? <p role="status">{questionStatus}</p> : null}
      </section>
      <section>
        <h2>Save this property</h2>
        <button type="button" onClick={toggleFavourite}>{saved ? 'Saved on this device' : 'Save on this device'}</button>
        <SaveSearch
          sourcePage="/listings/"
          alertKind="watch_property"
          assetClass="residential"
          area={city}
          criteria={city ? 'Watch a saved property in ' + city : 'Watch a saved property'}
          listingId={listingId}
          listingAddr={address}
          buttonLabel="Email me about this property"
        />
      </section>
    </div>
  );
}
