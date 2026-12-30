'use client';

import { useEffect, useMemo, useState } from 'react';
import { cleanHandRaiseToken, handRaiseQualifies, HAND_RAISE_CONSENT, leadIntentFromHandRaise, validateHandRaise, handRaiseMessage } from '../lib/hand-raise.mjs';

const INTENT_OPTIONS = [
  ['buying', 'Buying'],
  ['selling', 'Selling'],
  ['investing', 'Investing'],
] as const;

const TIMELINE_OPTIONS = [
  ['0-3', '0-3 months'],
  ['3-6', '3-6 months'],
  ['6-12', '6-12 months'],
  ['12+', '12+ months'],
  ['just-curious', 'Just curious'],
] as const;

export function HandRaiseForm() {
  const [request, setRequest] = useState('none');
  const [intents, setIntents] = useState<string[]>([]);
  const [timeline, setTimeline] = useState('');
  const [address, setAddress] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<'qualified' | 'later' | ''>('');
  const [src, setSrc] = useState('');
  const [issue, setIssue] = useState('');

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const pre = (query.get('intent') || '').split(',').map(cleanHandRaiseToken);
    setIntents(pre.filter(value => value === 'buying' || value === 'selling' || value === 'investing'));
    setSrc(cleanHandRaiseToken(query.get('src')));
    setIssue(cleanHandRaiseToken(query.get('issue')));
    const req = query.get('request');
    setRequest(req === 'valuation' || req === 'talk' ? req : 'none');
  }, []);

  const qualifies = handRaiseQualifies({ request, timeline, propertyAddress: address });
  const follow = !timeline
    ? "If you're planning a move in the next 6 months or want to know what your home is worth, a real person from PRIME will follow up."
    : qualifies
      ? 'Send this and a real person from PRIME will follow up with you.'
      : "No rush. Send this and we'll keep you in the loop. Want to hear from us sooner about what your home is worth? Add your address above.";

  const title = request === 'valuation' ? "What's your home worth?" : "What's your next move?";
  const lead = request === 'valuation'
    ? 'Tell us about your plans and add your address so we can get ready.'
    : "Tell us what you're planning and when.";
  const addressHelp = request === 'valuation'
    ? 'The address of the home you want valued.'
    : "Want to know what your home is worth? Add the address and we'll follow up about it. Leave it blank if you don't.";

  const intentSet = useMemo(() => new Set(intents), [intents]);

  useEffect(() => {
    if (!Object.keys(errors).length) return;
    const first = document.querySelector('.hand-raise-form .mr-error') as HTMLElement | null;
    first?.scrollIntoView({ block: 'center', inline: 'nearest' });
  }, [errors]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') || ''),
      email: String(data.get('email') || ''),
      phone: String(data.get('phone') || ''),
      propertyAddress: address,
      timeline,
      request,
      intents,
      src,
      issue,
      company: String(data.get('company') || ''),
    };
    const checked = validateHandRaise(payload);
    setErrors(checked.errors as unknown as Record<string, string>);
    setStatus('');
    if (!checked.ok) return;
    if (checked.honeypot) {
      setDone(checked.qualifies ? 'qualified' : 'later');
      return;
    }
    if (!checked.qualifies) {
      setDone('later');
      return;
    }
    setPending(true);
    try {
      const response = await fetch('/api/leads/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: checked.value.name,
          email: checked.value.email,
          phone: checked.value.phone,
          propertyAddress: checked.value.propertyAddress,
          intent: leadIntentFromHandRaise(checked.value.intents),
          kind: checked.value.request === 'valuation' || checked.value.intents.includes('selling') ? 'seller' : 'contact',
          subject: 'PRIME Insiders hand raise',
          message: handRaiseMessage(checked.value),
          sourcePage: '/insiders/hand-raise/',
          consent: true,
          handRaise: {
            request: checked.value.request,
            timeline: checked.value.timeline,
            propertyAddress: checked.value.propertyAddress,
          },
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body.ok === false) {
        setStatus(body.error || 'Your inquiry could not be saved. Please call 519-473-9992 or email info@primebrokerage.ca.');
        return;
      }
      setDone('qualified');
    } catch {
      setStatus('Your inquiry could not be saved. Please call 519-473-9992 or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  if (done === 'qualified') {
    return (
      <div className="hand-raise-done" role="status" tabIndex={-1}>
        <h1>Thanks. We've got it.</h1>
        <p>A real person from PRIME will follow up with you.</p>
        <p>Want to lock in a time now?</p>
        <a className="btn btn--primary" href="/contact-us/">Book a call with our team</a>
      </div>
    );
  }
  if (done === 'later') {
    return (
      <div className="hand-raise-done" role="status" tabIndex={-1}>
        <h1>Thanks for letting us know.</h1>
        <p>Good on you for thinking ahead. We'll keep you in the loop on what's happening in the market.</p>
        <p>When you're ready to make a move, just let us know.</p>
      </div>
    );
  }

  return (
    <form className="hand-raise-form" onSubmit={onSubmit} noValidate>
      <h1>{title}</h1>
      <p className="hand-raise-lead">{lead}</p>
      <div className="mr-honeypot" aria-hidden="true">
        <label htmlFor="hand-company">Company</label>
        <input id="hand-company" name="company" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      </div>
      <fieldset>
        <legend>What are you looking to do?</legend>
        <p className="hand-raise-sub">Pick all that apply.</p>
        <div className="hand-raise-grid hand-raise-intents">
          {INTENT_OPTIONS.map(([value, label]) => (
            <label className="mr-opt" key={value}>
              <input
                type="checkbox"
                checked={intentSet.has(value)}
                onChange={event => {
                  setIntents(current => event.target.checked ? [...current, value] : current.filter(item => item !== value));
                }}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        {errors.intents ? <p className="mr-error" role="alert">{errors.intents}</p> : null}
      </fieldset>
      <fieldset>
        <legend>When are you thinking?</legend>
        <div className="hand-raise-grid">
          {TIMELINE_OPTIONS.map(([value, label]) => (
            <label className="mr-opt" key={value}>
              <input type="radio" name="timeline" value={value} checked={timeline === value} onChange={() => setTimeline(value)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
        {errors.timeline ? <p className="mr-error" role="alert">{errors.timeline}</p> : null}
      </fieldset>
      <label className="mr-field">
        <span>Name</span>
        <input name="name" type="text" autoComplete="name" aria-invalid={errors.name ? true : undefined} />
      </label>
      {errors.name ? <p className="mr-error" role="alert">{errors.name}</p> : null}
      <label className="mr-field">
        <span>Email</span>
        <input name="email" type="email" autoComplete="email" aria-invalid={errors.email ? true : undefined} />
      </label>
      {errors.email ? <p className="mr-error" role="alert">{errors.email}</p> : null}
      <label className="mr-field">
        <span>Phone (optional)</span>
        <input name="phone" type="tel" autoComplete="tel" />
        <small>Add it if you'd prefer a call when we follow up.</small>
      </label>
      <label className="mr-field">
        <span>Property address (optional)</span>
        <input name="propertyAddress" type="text" autoComplete="off" value={address} onChange={event => setAddress(event.target.value)} />
        <small>{addressHelp}</small>
      </label>
      <p className="hand-raise-follow" aria-live="polite">{follow}</p>
      <button className="btn btn--primary" type="submit" disabled={pending}>{pending ? 'Sending' : 'Send to PRIME'}</button>
      {status ? <p className="mr-error" role="alert">{status}</p> : null}
      <p className="hand-raise-consent">{HAND_RAISE_CONSENT} Read our <a href="/privacy-policy/">privacy policy</a>.</p>
    </form>
  );
}
