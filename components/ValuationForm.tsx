'use client';

import { useMemo, useState } from 'react';
import {
  BUYER_CONSENT,
  OFFICE_LINE,
  PHONE_DISPLAY,
  PHONE_TEL,
  PROPERTY_TYPES,
  SELLER_CONSENT,
  SESSION_OFFER,
  TIMELINES,
  valuationType,
} from '../lib/seller-copy.mjs';
import { businessDays } from '../lib/call-times.mjs';
import { reportConfirmedLead, reportNamedEvent } from './report-lead';

export { valuationType };

const PLACES = ['London', 'Byron', 'Grand Bend', 'Bayfield', 'Exeter', 'Lambton Shores', 'Bluewater', 'Goderich', 'South Huron', 'St. Thomas', 'Sarnia', 'Lucan', 'Ilderton', 'Woodstock', 'Port Stanley', 'Huron County', 'Southwestern Ontario'];

const PLATFORM_CLASS: Record<string, string> = {
  house: 'residential',
  condo: 'residential',
  cottage: 'waterfront',
  farm: 'farms_land',
  commercial: 'commercial',
  other: 'residential',
};

function assetFor(type: string) {
  if (type === 'farm') return 'farm';
  if (type === 'commercial') return 'commercial';
  if (type === 'cottage') return 'recreational';
  return 'residential';
}

function ReplyPromise() {
  return (
    <div className="reply-promise">
      <p>A PRIME specialist replies within one business day.</p>
      <p>Prefer to talk now? Call 519 473 9992.</p>
    </div>
  );
}

function SessionOffer() {
  return (
    <div className="session-offer">
      <h2>The PRIME Pricing Strategy Session. Free, with no obligation.</h2>
      <p>Know your number, your best timing and exactly what to do before you list.</p>
      <ul>
        {SESSION_OFFER.map(([title, body]) => (
          <li key={title}><strong>{title}</strong> {body}</li>
        ))}
      </ul>
      <p>Because it&apos;s how we earn your trust. We&apos;d rather show you how we&apos;d sell your property than tell you. If PRIME isn&apos;t the right fit, you keep the plan anyway.</p>
      <p>It isn&apos;t a guaranteed price or a guaranteed sale. Nobody can honestly promise either. It&apos;s an honest, local, specialist view of your property and a clear plan to go after the best result.</p>
    </div>
  );
}

function CallPicker({
  onBook,
  pending,
}: {
  onBook: (value: string) => void;
  pending: boolean;
}) {
  const days = useMemo(() => businessDays(new Date(), 5), []);
  const [choice, setChoice] = useState('');
  return (
    <form className="call-picker" onSubmit={event => { event.preventDefault(); if (choice) onBook(choice); }}>
      <h2>Pick a time for your call</h2>
      <p>The next 5 business days. Morning, afternoon, or evening. This sends your preferred time to the PRIME team. It does not book a calendar.</p>
      {days.map(day => (
        <fieldset key={day}>
          <legend>{day}</legend>
          {['Morning', 'Afternoon', 'Evening'].map(part => {
            const value = day + ', ' + part;
            return (
              <label key={value}>
                <input type="radio" name="call-window" value={value} checked={choice === value} onChange={() => setChoice(value)} />
                {part}
              </label>
            );
          })}
        </fieldset>
      ))}
      <button type="submit" disabled={pending || !choice}>{pending ? 'Sending…' : 'Book my call'}</button>
    </form>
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
  preview?: '' | 'contact' | 'thanks' | 'curious' | 'plan' | 'soon' | 'session';
}) {
  const starting = valuationType(initialType);
  const previewPath = preview === 'thanks' || preview === 'curious' ? 'curious' : preview === 'plan' ? 'plan' : preview === 'soon' ? 'soon' : '';
  const [step, setStep] = useState(previewPath ? 3 : preview === 'contact' || preview === 'session' ? 2 : 1);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [rural, setRural] = useState(false);
  const [address, setAddress] = useState(preview ? 'Sample property, Southwestern Ontario' : '');
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [timeline, setTimeline] = useState(preview === 'session' || previewPath === 'plan' ? '3-12' : previewPath === 'soon' ? '0-3' : previewPath === 'curious' ? 'curious' : '');
  const [firstName, setFirstName] = useState(preview ? 'Preview' : '');
  const [email, setEmail] = useState(preview === 'contact' ? 'name@example.com' : '');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [booked, setBooked] = useState('');
  const [showPicker, setShowPicker] = useState(preview === 'session' || previewPath === 'plan' || previewPath === 'soon');
  const [draft, setDraft] = useState({
    address: preview ? 'Sample property, Southwestern Ontario' : '',
    assetClass: starting,
    area: initialArea,
  });
  const query = address.trim().toLowerCase();
  const suggestions = query.length >= 2
    ? PLACES.filter(place => place.toLowerCase().includes(query)).slice(0, 6)
    : [];
  const phoneRequired = timeline === '0-3' || timeline === '3-12';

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
      area: String(form.get('area') || initialArea),
    };
    setDraft(next);
    setAddress(nextAddress);
    if (!preview) {
      fetch('/api/measure/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          type: 'valuation_start',
          sourcePage,
          area: next.area,
          assetClass: PLATFORM_CLASS[next.assetClass] || 'residential',
        }),
      }).catch(() => {});
    }
    setStep(2);
  }

  async function sendLead(preferredTime = '') {
    const response = await fetch('/api/leads/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: firstName,
        email,
        phone,
        propertyAddress: draft.address,
        city: draft.area,
        message: notes,
        intent: 'sell',
        kind: 'walkthrough',
        asset: assetFor(draft.assetClass),
        assetClass: 'seller',
        subject: 'Home value',
        sourcePage,
        timeline,
        preferredTime,
        consent: true,
      }),
    });
    const data = await response.json();
    if (!response.ok || data.ok === false) throw new Error(data.error || 'The request was not saved. Call ' + PHONE_DISPLAY + '.');
    if (preferredTime) reportNamedEvent('call_time_selected', { source_page: sourcePage.split('?')[0] });
    else reportConfirmedLead(data, { lead_type: 'valuation', source_page: sourcePage, asset_class: 'seller', area: draft.area });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!timeline) {
      setStatus('Please choose when you are thinking of moving.');
      return;
    }
    if (preview) {
      setStep(3);
      setShowPicker(timeline !== 'curious');
      return;
    }
    const form = new FormData(event.currentTarget);
    if (form.get('consent') !== 'yes') {
      setStatus('Please agree to be contacted about this valuation.');
      return;
    }
    setPending(true);
    setStatus(null);
    try {
      await sendLead('');
      setStep(3);
      setShowPicker(timeline !== 'curious');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The request was not saved. Call ' + PHONE_DISPLAY + ' or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  async function book(value: string) {
    if (preview) {
      setBooked(value);
      return;
    }
    setPending(true);
    setStatus(null);
    try {
      await sendLead(value);
      setBooked(value);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The time was not saved. Call ' + PHONE_DISPLAY + '.');
    } finally {
      setPending(false);
    }
  }

  if (step === 3) {
    const path = timeline === '0-3' ? 'soon' : timeline === '3-12' ? 'plan' : 'curious';
    return (
      <div className="thank-you" role="status" data-valuation-preview={preview || undefined} data-value-path={path}>
        {path === 'curious' ? (
          <>
            <h2>You&apos;re in. Your market snapshot is on its way.</h2>
            <p>Thanks, {firstName || 'there'}. Here&apos;s what happens next:</p>
            <ol>
              <li><strong>Today:</strong> we email your free market snapshot for your area, plus the PRIME Seller Prep Checklist.</li>
              <li><strong>Within one business day:</strong> a PRIME specialist emails your property&apos;s value range.</li>
              <li><strong>Every month:</strong> you&apos;ll get a short home value update so you always know where you stand. Unsubscribe any time.</li>
            </ol>
            <div className="soft-offer">
              <p>Want more than a range? Book a free PRIME Pricing Strategy Session whenever you&apos;re ready. You&apos;ll get a proper opinion of value and a plan to sell for top dollar, with no obligation.</p>
              <button type="button" onClick={() => setShowPicker(true)}>Book my free session</button>
            </div>
          </>
        ) : null}
        {path === 'plan' ? (
          <>
            <h2>Your range is coming. Now let&apos;s build your plan.</h2>
            <p>Thanks, {firstName || 'there'}. A PRIME specialist will email your value range within one business day.</p>
            <p>Because you&apos;re planning a move in the next year, you qualify for a free PRIME Pricing Strategy Session: a proper opinion of value plus a plan to sell for top dollar. Pick a time for a 15-minute call to set it up.</p>
            <SessionOffer />
          </>
        ) : null}
        {path === 'soon' ? (
          <>
            <h2>You&apos;re moving soon. We&apos;ll call you today.</h2>
            <p>Thanks, {firstName || 'there'}. Because your timeline is short, a PRIME specialist will call you today if you reached us during business hours, or first thing the next business day if not. We&apos;ll email your value range within one business day too.</p>
            <p>Want to lock in a time instead? Pick one below.</p>
            <SessionOffer />
          </>
        ) : null}
        <p>A PRIME specialist replies within one business day.</p>
        {booked ? (
          <p>You&apos;re booked for {booked}. You&apos;ll get a confirmation email from info@primebrokerage.ca with what to have handy.</p>
        ) : null}
        {showPicker && !booked ? <CallPicker onBook={book} pending={pending} /> : null}
        <p>Or call us now: <a className="button" href={'tel:' + PHONE_TEL}>Call {PHONE_DISPLAY}</a></p>
        {status ? <p role="alert">{status}</p> : null}
      </div>
    );
  }

  return (
    <div className="valuation-steps" data-step={step} data-valuation-preview={preview || undefined}>
      {step === 1 && intro ? (
        <div className="value-block">
          <h2>What a value request includes</h2>
          <ul className="what-you-get">
            <li>A real person reviews your property: house, condo, cottage, farm or commercial.</li>
            <li>Your range arrives by email from a PRIME specialist.</li>
            <li>Want the full picture? Book a free PRIME Pricing Strategy Session.</li>
          </ul>
        </div>
      ) : null}
      {step === 1 ? <p className="asset-lead">A PRIME specialist prepares your value within one business day.</p> : null}
      <div className="step-progress" aria-label={'Step ' + step + ' of 2'}>
        <span className={step > 1 ? 'is-done' : 'is-current'}>1. About the property</span>
        <span className={step === 2 ? 'is-current' : ''}>2. Where should we send it?</span>
      </div>
      <p className="eyebrow">Step {step} of 2{step === 1 ? ': About the property' : ': Where should we send your range?'}</p>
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
              <label className="field"><span>Property address</span>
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
              {PROPERTY_TYPES.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <button type="submit">Next: where should we send it?</button>
          <p className="form-note">Takes about 30 seconds.</p>
        </form>
      ) : (
        <>
        <form className="inquiry-form" onSubmit={submit}>
          <p>{draft.address}</p>
          <ReplyPromise />
          <fieldset>
            <legend>When are you thinking of moving?</legend>
            {TIMELINES.map(item => (
              <label className="check" key={item.value}>
                <input type="radio" name="timeline" value={item.value} checked={timeline === item.value} required onChange={() => { setTimeline(item.value); setShowPicker(item.value === '0-3' || item.value === '3-12'); }} />
                <span>{item.label}</span>
              </label>
            ))}
          </fieldset>
          <label className="field"><span>First name</span>
            <input name="firstName" required autoComplete="given-name" maxLength={80} value={firstName} onChange={event => setFirstName(event.target.value)} />
          </label>
          <label className="field"><span>Email</span>
            <input name="email" type="email" required autoComplete="email" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} />
          </label>
          <label className="field"><span>Mobile phone{phoneRequired ? '' : ' (optional)'}</span>
            <input name="phone" type="tel" required={phoneRequired} autoComplete="tel" maxLength={40} value={phone} onChange={event => setPhone(event.target.value)} />
          </label>
          <label className="field"><span>Anything we should know?</span>
            <textarea name="notes" rows={3} maxLength={2000} placeholder="Recent updates, acreage, lake frontage, rental income…" value={notes} onChange={event => setNotes(event.target.value)} />
          </label>
          <label className="check">
            <input name="consent" type="checkbox" value="yes" required={preview === ''} />
            <span>{SELLER_CONSENT}</span>
          </label>
          <p className="form-note">We never sell your information. {OFFICE_LINE}.</p>
          {showAgreement ? <p className="representation-note">An inquiry does not create a representation agreement.</p> : null}
          <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send me my value range'}</button>
          <button type="button" className="button secondary" onClick={() => setStep(1)}>Back</button>
        </form>
        {(timeline === '0-3' || timeline === '3-12') ? (
          <div className="session-step" data-pricing-session="true">
            <SessionOffer />
            <button type="button" className="button" onClick={() => setShowPicker(true)}>Book a free Pricing Strategy Session</button>
            {showPicker ? <CallPicker onBook={book} pending={pending} /> : null}
          </div>
        ) : null}
        </>
      )}
      {status ? <p role="alert">{status}</p> : null}
    </div>
  );
}

export const buyerConsent = BUYER_CONSENT;
