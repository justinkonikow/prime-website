'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  INSIDERS_CONSENT,
  REGION_OPTIONS,
  RETRY_MESSAGE,
  WATCH_OPTIONS,
} from '../lib/insiders-copy.mjs';

type Errors = Record<string, string>;

function newEventId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'mr-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

export function MarketReportForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);
  const [utmContent, setUtmContent] = useState('');

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('utm_content') || '';
    setUtmContent(value);
  }, []);

  const source = useMemo(() => {
    const key = utmContent.trim().toLowerCase();
    return key === 'broad' || key === 'farms' || key === 'invest' ? key : '';
  }, [utmContent]);

  useEffect(() => {
    if (!Object.keys(errors).length) return;
    const first = document.querySelector('.mr-card .mr-error') as HTMLElement | null;
    first?.scrollIntoView({ block: 'center', inline: 'nearest' });
    const shell = document.querySelector('.prime-app-shell') as HTMLElement | null;
    const banner = document.querySelector('.consent-banner');
    if (!shell || !banner) return;
    const limit = Math.min(shell.getBoundingClientRect().bottom, banner.getBoundingClientRect().top - 16);
    const sliced = [...document.querySelectorAll('.mr-card input, .mr-card button, .mr-card .mr-opt')].find(node => {
      const rect = (node as HTMLElement).getBoundingClientRect();
      return rect.width > 2 && rect.height > 2 && rect.top < limit && rect.bottom > limit;
    }) as HTMLElement | undefined;
    if (!sliced) return;
    shell.scrollTop += Math.ceil(sliced.getBoundingClientRect().bottom - limit + 8);
  }, [errors]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const watch = data.getAll('watch').map(value => String(value));
    const nextErrors: Errors = {};
    const firstName = String(data.get('firstName') || '').trim();
    const email = String(data.get('email') || '').trim();
    const region = String(data.get('region') || '');
    if (!region) nextErrors.region = 'Please pick where you are looking.';
    if (!watch.length) nextErrors.watch = 'Please pick at least one.';
    if (!firstName) nextErrors.firstName = 'Please enter your first name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = 'Please enter a valid email address.';
    if (data.get('consent') !== 'yes') nextErrors.consent = 'Please agree to receive the report and PRIME Insiders.';
    setErrors(nextErrors);
    setStatus('');
    if (Object.keys(nextErrors).length) {
      const first = form.querySelector('[aria-invalid="true"], .mr-error') as HTMLElement | null;
      first?.focus?.();
      return;
    }

    const eventId = newEventId();
    setPending(true);
    try {
      const response = await fetch('/api/insiders-signup/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          firstName,
          email,
          region,
          watch,
          consent: true,
          source,
          utm_content: utmContent,
          eventId,
          eventSourceUrl: window.location.origin + '/market-report/',
          company: String(data.get('company') || ''),
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.ok) {
        setStatus(body.error || RETRY_MESSAGE);
        return;
      }
      window.location.assign(body.next || ('/market-report/thanks/?event_id=' + encodeURIComponent(eventId)));
    } catch {
      setStatus(RETRY_MESSAGE);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="mr-card" id="get" onSubmit={onSubmit} noValidate>
      <h2>Get your free report</h2>
      <p className="mr-sub">Two quick picks, then tell us where to send it.</p>
      <input type="hidden" name="utm_content" value={utmContent} />
      <div className="mr-honeypot" aria-hidden="true">
        <label htmlFor="mr-company">Company</label>
        <input id="mr-company" name="company" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      </div>

      <fieldset aria-describedby={errors.region ? 'mr-region-error' : undefined}>
        <legend>Where are you looking? <small>Pick one</small></legend>
        <div className="mr-opts">
          {REGION_OPTIONS.map(option => (
            <label className="mr-opt" key={option.value}>
              <input type="radio" name="region" value={option.value} aria-invalid={errors.region ? true : undefined} />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        {errors.region ? <p className="mr-error" id="mr-region-error" role="alert">{errors.region}</p> : null}
      </fieldset>

      <fieldset aria-describedby={errors.watch ? 'mr-watch-error' : undefined}>
        <legend>What are you watching? <small>Pick any</small></legend>
        <div className="mr-opts">
          {WATCH_OPTIONS.map(option => (
            <label className="mr-opt" key={option.value}>
              <input type="checkbox" name="watch" value={option.value} />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        {errors.watch ? <p className="mr-error" id="mr-watch-error" role="alert">{errors.watch}</p> : null}
      </fieldset>

      <div className="mr-row">
        <div className="mr-field">
          <label htmlFor="mr-fname">First name</label>
          <input id="mr-fname" name="firstName" type="text" autoComplete="given-name" aria-invalid={errors.firstName ? true : undefined} aria-describedby={errors.firstName ? 'mr-fname-error' : undefined} />
          {errors.firstName ? <p className="mr-error" id="mr-fname-error" role="alert">{errors.firstName}</p> : null}
        </div>
        <div className="mr-field">
          <label htmlFor="mr-email">Email</label>
          <input id="mr-email" name="email" type="email" autoComplete="email" aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? 'mr-email-error' : undefined} />
          {errors.email ? <p className="mr-error" id="mr-email-error" role="alert">{errors.email}</p> : null}
        </div>
      </div>

      <label className="mr-consent">
        <input type="checkbox" name="consent" value="yes" aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? 'mr-consent-error' : undefined} />
        <span>{INSIDERS_CONSENT}</span>
      </label>
      {errors.consent ? <p className="mr-error" id="mr-consent-error" role="alert">{errors.consent}</p> : null}

      <button className="btn btn--primary mr-submit" type="submit" disabled={pending}>{pending ? 'Sending' : 'Send me the report'}</button>
      {status ? <p className="mr-error" role="alert">{status}</p> : null}
      <p className="mr-fine">PRIME Real Estate Brokerage, 302-200 Villagewalk Boulevard, London, ON N5X 0A6. 519-473-9992. <a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a>. Unsubscribe with the link in any email. <a href="/privacy-policy/">Privacy policy</a>.</p>
    </form>
  );
}
