'use client';

import { useState } from 'react';
import { INSIDERS_CONSENT, RETRY_MESSAGE } from '../lib/insiders-copy.mjs';

export function FooterInsidersSignup() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState('');
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const firstName = String(data.get('firstName') || '').trim();
    const email = String(data.get('email') || '').trim();
    const nextErrors: Record<string, string> = {};
    if (!firstName) nextErrors.firstName = 'Please enter your first name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = 'Please enter a valid email address.';
    if (data.get('consent') !== 'yes') nextErrors.consent = 'Please agree to receive PRIME Insiders.';
    setErrors(nextErrors);
    setStatus('');
    if (Object.keys(nextErrors).length) return;
    setPending(true);
    try {
      const response = await fetch('/api/insiders-signup/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          firstName,
          email,
          consent: true,
          source: 'footer',
          company: String(data.get('company') || ''),
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.ok) {
        setStatus(body.error || RETRY_MESSAGE);
        return;
      }
      setDone(true);
    } catch {
      setStatus(RETRY_MESSAGE);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="footer-insiders" aria-labelledby="footer-insiders-title">
      <div>
        <p className="footer-insiders-kicker">PRIME Insiders</p>
        <h2 id="footer-insiders-title">Get the free Ontario report</h2>
        <p>Monthly market updates, listings, events and real estate news. Leave any time.</p>
      </div>
      {done ? (
        <p className="footer-insiders-done" role="status">You are on the list. Watch for PRIME Insiders in your inbox.</p>
      ) : (
        <form className="footer-insiders-form" onSubmit={onSubmit} noValidate>
          <div className="mr-honeypot" aria-hidden="true">
            <label htmlFor="footer-company">Company</label>
            <input id="footer-company" name="company" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          </div>
          <div className="footer-insiders-fields">
            <label>
              <span>First name</span>
              <input name="firstName" type="text" autoComplete="given-name" aria-invalid={errors.firstName ? true : undefined} />
            </label>
            <label>
              <span>Email</span>
              <input name="email" type="email" autoComplete="email" aria-invalid={errors.email ? true : undefined} />
            </label>
          </div>
          {errors.firstName ? <p className="mr-error" role="alert">{errors.firstName}</p> : null}
          {errors.email ? <p className="mr-error" role="alert">{errors.email}</p> : null}
          <label className="footer-insiders-consent">
            <input type="checkbox" name="consent" value="yes" />
            <span>{INSIDERS_CONSENT}</span>
          </label>
          {errors.consent ? <p className="mr-error" role="alert">{errors.consent}</p> : null}
          <button className="btn btn--primary" type="submit" disabled={pending}>{pending ? 'Sending' : 'Join PRIME Insiders'}</button>
          {status ? <p className="mr-error" role="alert">{status}</p> : null}
        </form>
      )}
    </section>
  );
}
