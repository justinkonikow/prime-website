'use client';

import { useEffect, useMemo, useState } from 'react';
import { WEBSITE_PHONE_DISPLAY, WEBSITE_PHONE_TEL } from '../lib/site-config';
import {
  BUYER_CONSENT,
  PROPERTY_TYPES,
  SELLER_CONSENT,
  PICKER_NOTE,
  SESSION_FOLLOW_UP,
  SESSION_OFFER,
  TIMELINES,
  VALUE_RANGE_PROMISE,
  valuationType,
} from '../lib/seller-copy.mjs';
import { callWindows } from '../lib/call-times.mjs';
import { phoneError } from '../lib/phone.mjs';
import { sellerAsset, sellerAssetClass } from '../lib/seller-asset.mjs';
import { curiousWatchHref, sellerCity } from '../lib/seller-town.mjs';
import { reportConfirmedLead, reportNamedEvent } from './report-lead';
import { finishInquiry, inquiryFields } from './inquiry-fields';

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


function SessionOffer() {
  return (
    <div className="session-offer">
      <h2>The PRIME Pricing Strategy Session. Free, with no obligation.</h2>
      <ul>
        {SESSION_OFFER.map(([title, body]) => (
          <li key={title}><strong>{title}</strong> {body}</li>
        ))}
      </ul>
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
  const days = useMemo(() => {
    const grouped: { day: string; parts: string[] }[] = [];
    for (const window of callWindows(new Date(), 5)) {
      const last = grouped[grouped.length - 1];
      if (!last || last.day !== window.day) grouped.push({ day: window.day, parts: [window.part] });
      else last.parts.push(window.part);
    }
    return grouped;
  }, []);
  const [choice, setChoice] = useState('');
  const [note, setNote] = useState('');
  return (
    <form className="call-picker" onSubmit={event => { event.preventDefault(); if (!choice) { setNote('Choose a morning, afternoon, or evening.'); return; } onBook(choice); }}>
      <h2>Choose a time that works for your call</h2>
      <p>Choose a time at least two hours from now. Past times are not offered. This sends your preferred time to the PRIME team. It does not book a calendar.</p>
      {days.map(day => (
        <fieldset key={day.day}>
          <legend>{day.day}</legend>
          {day.parts.map(part => {
            const value = day.day + ', ' + part;
            return (
              <label key={value}>
                <input type="radio" name="call-window" value={value} checked={choice === value} onChange={() => setChoice(value)} />
                {part}
              </label>
            );
          })}
        </fieldset>
      ))}
      <button className="button" type="submit" disabled={pending}>{pending ? 'Sending…' : 'Request this time'}</button>
      {note ? <p role="alert">{note}</p> : null}
    </form>
  );
}

export function ValuationForm({
  initialType = 'residential',
  initialArea = '',
  showAgreement = false,
  intro = true,
  initialAddress = '',
  sourcePage = '/home-valuation/',
  preview = '',
  leadIn = '',
  bullets = [],
  typePicker = 'pills',
}: {
  initialType?: string;
  initialArea?: string;
  showAgreement?: boolean;
  intro?: boolean;
  initialAddress?: string;
  sourcePage?: string;
  preview?: '' | 'contact' | 'thanks' | 'curious' | 'plan' | 'soon' | 'session';
  leadIn?: string;
  bullets?: string[];
  typePicker?: 'pills' | 'select';
}) {
  const starting = valuationType(initialType);
  const previewPath = preview === 'thanks' || preview === 'curious' ? 'curious' : preview === 'plan' ? 'plan' : preview === 'soon' ? 'soon' : '';
  const [step, setStep] = useState(previewPath ? 3 : preview === 'contact' || preview === 'session' ? 2 : 1);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [rural, setRural] = useState(false);
  const [lot, setLot] = useState('');
  const [concession, setConcession] = useState('');
  const [township, setTownship] = useState('');
  const [propertyType, setPropertyType] = useState(starting);
  const carried = initialAddress.trim().slice(0, 160);
  const [address, setAddress] = useState(preview ? 'Sample property, Southwestern Ontario' : carried);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [timeline, setTimeline] = useState(preview === 'session' || previewPath === 'plan' ? '3-12' : previewPath === 'soon' ? '0-3' : previewPath === 'curious' ? 'curious' : '');
  const [firstName, setFirstName] = useState(preview ? 'Preview' : '');
  const [email, setEmail] = useState(preview === 'contact' ? 'name@example.com' : '');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [booked, setBooked] = useState('');
  const [inquiryId, setInquiryId] = useState('');
  const [fubPersonId, setFubPersonId] = useState<number | null>(null);
  const [draft, setDraft] = useState({
    address: preview ? 'Sample property, Southwestern Ontario' : carried,
    assetClass: starting,
    area: sellerCity(preview ? 'Sample property, Southwestern Ontario' : carried, initialArea),
      platformClass: PLATFORM_CLASS[starting] || sellerAssetClass(starting),
  });
  const query = address.trim().toLowerCase();
  const suggestions = query.length >= 2
    ? PLACES.filter(place => place.toLowerCase().includes(query)).slice(0, 6)
    : [];
  const phoneRequired = timeline === '0-3' || timeline === '3-12';

  function goBack() {
    setStatus(null);
    setStep(1);
  }

  useEffect(() => {
    if (step !== 2 || typeof window === 'undefined') return;
    const form = document.querySelector('[data-step="2"]');
    form?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, [step]);

  function remember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nextLot = String(form.get('lot') || lot).trim();
    const nextConcession = String(form.get('concession') || concession).trim();
    const nextTownship = String(form.get('township') || township).trim();
    const street = String(form.get('address') || address).trim();
    const nextAddress = rural
      ? ['Lot ' + nextLot, nextConcession ? 'Concession ' + nextConcession : '', nextTownship].filter(Boolean).join(', ')
      : street;
    const nextType = String(form.get('assetClass') || propertyType || starting);
    const nextArea = rural
      ? sellerCity(nextTownship || nextAddress, String(form.get('area') || initialArea))
      : sellerCity(nextAddress, initialArea);
    const next = {
      address: nextAddress,
      assetClass: nextType,
      area: nextArea,
      platformClass: PLATFORM_CLASS[nextType] || sellerAssetClass(nextType),
    };
    setLot(nextLot);
    setConcession(nextConcession);
    setTownship(nextTownship);
    setPropertyType(nextType);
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
          assetClass: next.platformClass,
        }),
      }).catch(() => {});
    }
    setStep(2);
  }

  async function sendLead() {
    const formKey = 'valuation:' + sourcePage;
    const tracking = inquiryFields(formKey, {
      sourcePage,
      inquiry_path: 'valuation',
      city: draft.area,
      assetClass: draft.platformClass,
      kind: 'walkthrough',
      intent: 'sell',
    });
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
        asset: sellerAsset(draft.assetClass),
        assetClass: draft.platformClass,
        subject: 'Home value',
        sourcePage: tracking.sourcePage,
        timeline,
        preferredTime: '',
        consent: true,
        inquiry_id: tracking.inquiry_id,
        first_discovery: tracking.first_discovery,
        current_inquiry: tracking.current_inquiry,
        campaign: tracking.campaign,
      }),
    });
    const data = await response.json();
    if (!response.ok || data.ok === false) throw new Error(data.error || 'The request was not saved. Call ' + WEBSITE_PHONE_DISPLAY + '.');
    if (typeof data.inquiry_id === 'string' && data.inquiry_id) setInquiryId(data.inquiry_id);
    else if (typeof data.reference === 'string' && data.reference) setInquiryId(data.reference);
    if (Number.isInteger(data.crm_receipt_id)) setFubPersonId(data.crm_receipt_id);
    finishInquiry('valuation:' + sourcePage);
    reportConfirmedLead(data, { lead_type: 'valuation', source_page: sourcePage, asset_class: draft.platformClass, area: draft.area, inquiry_path: 'valuation' });
    return data;
  }

  async function saveCallTime(preferredTime: string) {
    if (!inquiryId) throw new Error('The request was not saved. Call ' + WEBSITE_PHONE_DISPLAY + '.');
    const response = await fetch('/api/leads/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'update_call_time',
        inquiry_id: inquiryId,
        fubPersonId,
        preferredTime,
        name: firstName,
        email,
        phone,
        consent: true,
        sourcePage,
      }),
    });
    const data = await response.json();
    if (!response.ok || data.ok === false) throw new Error(data.error || 'The time was not saved. Call ' + WEBSITE_PHONE_DISPLAY + '.');
    reportNamedEvent('call_time_selected', { source_page: sourcePage.split('?')[0] });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!timeline) {
      setStatus('Please choose when you are thinking of moving.');
      return;
    }
    const phoneIssue = phoneError(phone, { required: phoneRequired });
    if (phoneIssue) {
      setStatus(phoneIssue);
      return;
    }
    if (preview) {
      setStep(3);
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
      await sendLead();
      setStep(3);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The request was not saved. Call ' + WEBSITE_PHONE_DISPLAY + ' or email info@primebrokerage.ca.');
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
      await saveCallTime(value);
      setBooked(value);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The time was not saved. Call ' + WEBSITE_PHONE_DISPLAY + '.');
    } finally {
      setPending(false);
    }
  }

  if (step === 3) {
    const path = timeline === '0-3' ? 'soon' : timeline === '3-12' ? 'plan' : 'curious';
    const session = path === 'soon' || path === 'plan';
    return (
      <div className="thank-you" role="status" data-valuation-preview={preview || undefined} data-value-path={path}>
        {path === 'soon' ? <h2>You&apos;re moving soon.</h2> : null}
        {path === 'plan' ? <h2>Your range is coming. Now let&apos;s build your plan.</h2> : null}
        {session ? (
          <p>Thanks, {firstName || 'there'}. {SESSION_FOLLOW_UP}</p>
        ) : (
          <>
            <p>Thanks, we&apos;ve got your request.</p>
            <p>{VALUE_RANGE_PROMISE}</p>
          </>
        )}
        {path === 'plan' ? <p>Choose a time that works for your call. A PRIME specialist will confirm by email.</p> : null}
        {path === 'curious' ? (
          <p>
            <a href={curiousWatchHref(draft.area || initialArea)}>Ask PRIME to watch this area</a>
            {' or call '}
            <a href={'tel:' + WEBSITE_PHONE_TEL}>{WEBSITE_PHONE_DISPLAY}</a>.
          </p>
        ) : null}
        {session ? <SessionOffer /> : null}
        {booked ? (
          <p>Your preferred time is {booked}. A PRIME specialist will confirm by email.</p>
        ) : null}
        {session && !booked ? <CallPicker onBook={book} pending={pending} /> : null}
        {session && !booked ? <p>{PICKER_NOTE}</p> : null}
        {session ? <p>Or call <a href={'tel:' + WEBSITE_PHONE_TEL}>{WEBSITE_PHONE_DISPLAY}</a>.</p> : null}
        {status ? <p role="alert">{status}</p> : null}
      </div>
    );
  }

  return (
    <div className="valuation-steps" data-step={step} data-valuation-preview={preview || undefined}>
      {leadIn ? <p>{leadIn}</p> : null}
      {bullets.length ? (
        <ul className="what-you-get">
          {bullets.map(item => <li key={item}>{item}</li>)}
        </ul>
      ) : null}
      {step === 1 && intro ? (
        <div className="value-block">
          <p>{VALUE_RANGE_PROMISE}</p>
          <p>Free, with no obligation.</p>
        </div>
      ) : null}
      <div className={typePicker === 'select' ? 'step-progress' : 'step-progress valuation-step-pills'} aria-label={'Step ' + step + ' of 2'}>
        {step === 2 ? (
          <button type="button" className="is-done" onClick={goBack}>1. About the property</button>
        ) : (
          <span className="is-current">1. About the property</span>
        )}
        <span className={step === 2 ? 'is-current' : ''}>2. Where should we send it?</span>
      </div>
      {step === 1 ? (
        <form className="inquiry-form" onSubmit={remember}>
          {rural ? (
            <>
              <label className="field"><span>Lot</span><input name="lot" required maxLength={40} value={lot} onChange={event => setLot(event.target.value)} /></label>
              <label className="field"><span>Concession</span><input name="concession" required maxLength={40} value={concession} onChange={event => setConcession(event.target.value)} /></label>
              <label className="field"><span>Township</span><input name="township" required maxLength={80} value={township} onChange={event => setTownship(event.target.value)} /></label>
              <label className="field"><span>Area</span>
                <input name="area" defaultValue={draft.area} maxLength={120} />
              </label>
              <button type="button" className="rural-toggle" onClick={() => setRural(false)}>Use a street address instead</button>
            </>
          ) : (
            <div className="address-suggest">
              <label className="field field-address"><span>Property address</span>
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
                  placeholder="Street address, town or city"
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
              <button type="button" className="rural-toggle" onClick={() => setRural(true)}>Rural lot without a street address?</button>
              <input type="hidden" name="area" value={sellerCity(address, initialArea)} />
            </div>
          )}
          {typePicker === 'select' ? (
            <label className="field"><span>Property type</span>
              <select name="assetClass" value={propertyType} onChange={event => setPropertyType(event.target.value)}>
                {PROPERTY_TYPES.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
            </label>
          ) : (
            <fieldset className="valuation-type-pills">
              <legend>Property type</legend>
              <input type="hidden" name="assetClass" value={propertyType} />
              <div className="valuation-pill-row" role="radiogroup" aria-label="Property type">
                {PROPERTY_TYPES.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={propertyType === value}
                    className={propertyType === value ? 'is-current' : ''}
                    onClick={() => setPropertyType(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <button type="submit">Next: where should we send it?</button>
          <p className="form-note">Takes about 30 seconds.</p>
        </form>
      ) : (
        <>
        <form className="inquiry-form" onSubmit={submit}>
          <p className="valuation-back-row">
            <button type="button" className="valuation-back" onClick={goBack}>Back</button>
            <button type="button" className="valuation-edit-address" onClick={goBack}>Edit address</button>
          </p>
          <p>{draft.address}</p>
          <fieldset className={typePicker === 'select' ? undefined : 'valuation-timeline-pills'}>
            <legend>When are you thinking of moving?</legend>
            {TIMELINES.map(item => (
              <label className="check" key={item.value}>
                <input type="radio" name="timeline" value={item.value} checked={timeline === item.value} required onChange={() => setTimeline(item.value)} />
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
            <input name="phone" type="tel" required={phoneRequired} autoComplete="tel" maxLength={40} inputMode="tel" value={phone} onChange={event => setPhone(event.target.value)} onBlur={event => { const issue = phoneError(event.currentTarget.value); if (issue) setStatus(issue); }} />
          </label>
          <label className="field"><span>Anything we should know?</span>
            <textarea name="notes" rows={3} maxLength={2000} placeholder="Recent updates, acreage, lake frontage, rental income…" value={notes} onChange={event => setNotes(event.target.value)} />
          </label>
          <label className="check">
            <input name="consent" type="checkbox" value="yes" required={preview === ''} />
            <span>{SELLER_CONSENT}</span>
          </label>
          <p className="form-note">We never sell your information. Serving sellers across London, Middlesex, Elgin, Oxford, Perth, Huron, Lambton Shores, and Southwestern Ontario.</p>
          {showAgreement ? <p className="representation-note">An inquiry does not create a representation agreement.</p> : null}
          <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send me my value range'}</button>
          <p className="what-next">{VALUE_RANGE_PROMISE}</p>
        </form>
        </>
      )}
      {status ? <p role="alert">{status}</p> : null}
    </div>
  );
}

export const buyerConsent = BUYER_CONSENT;
