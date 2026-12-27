'use client';

import { FormEvent, useEffect, useState } from 'react';
import { reportNamedEvent } from './report-lead';
import { finishInquiry, inquiryFields } from './inquiry-fields';
import { competingBrokerageEmail, VOW_BROKERAGE_BLOCK_MESSAGE } from '../lib/vow-access.mjs';
import { SavedHomes } from './SavedHomes';
import { SavedSearches } from './SavedSearches';

type Preview = '' | 'signup' | 'terms' | 'welcome';
type AccountTab = 'create' | 'signin';

const TERMS_PREVIEW = 'PRIME terms of use. You are a consumer who is genuinely interested in buying, selling or leasing property. Listing information is for your personal use. This is not a representation agreement.';

export function AccountDesk({
  preview = '',
  area = '',
  asset = '',
  sourcePage = '/account/',
  initialTab = 'create',
}: {
  preview?: Preview;
  area?: string;
  asset?: string;
  sourcePage?: string;
  initialTab?: AccountTab;
}) {
  const [tab, setTab] = useState<AccountTab>(preview ? 'create' : initialTab);
  const [step, setStep] = useState<'signup' | 'terms' | 'welcome' | 'check'>(preview === 'welcome' ? 'welcome' : preview === 'terms' ? 'terms' : 'signup');
  const [terms] = useState(preview === 'terms' ? TERMS_PREVIEW : '');
  const [receipt, setReceipt] = useState(preview ? 'preview' : '');
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);
  const [emailHint, setEmailHint] = useState('');

  useEffect(() => {
    if (preview) return;
    void recordTerms();
  }, [preview]);

  useEffect(() => {
    if (preview) return;
    const hash = window.location.hash.replace(/^#/, '');
    const verify = hash.startsWith('verify=') ? decodeURIComponent(hash.slice('verify='.length)) : '';
    const magic = hash.startsWith('magic=') ? decodeURIComponent(hash.slice('magic='.length)) : '';
    if (!verify && !magic) return;
    const token = verify || magic;
    const path = verify ? '/api/account/verify/' : '/api/account/magic/';
    fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) })
      .then(async response => {
        if (response.ok) setStep('welcome');
        else setStatus('That link is invalid or expired.');
      })
      .catch(() => setStatus('That link is invalid or expired.'));
    window.history.replaceState(null, '', window.location.pathname);
  }, [preview]);

  function chooseTab(next: AccountTab) {
    setTab(next);
    setStatus('');
    if (preview || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (next === 'signin') url.searchParams.set('mode', 'signin');
    else url.searchParams.delete('mode');
    url.searchParams.delete('tab');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  function warnBrokerageEmail(value: string) {
    setEmailHint(competingBrokerageEmail(value) ? VOW_BROKERAGE_BLOCK_MESSAGE : '');
  }

  async function recordTerms() {
    if (preview) {
      setReceipt('preview');
      return;
    }
    try {
      const response = await fetch('/api/account/terms/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      const data = await response.json();
      if (response.ok && data.receipt) setReceipt(data.receipt);
    } catch {
      setStatus('Open the Terms of Use link, then try again.');
    }
  }

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview) {
      setStep('welcome');
      return;
    }
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') || '');
    if (competingBrokerageEmail(email)) {
      setEmailHint(VOW_BROKERAGE_BLOCK_MESSAGE);
      setStatus(VOW_BROKERAGE_BLOCK_MESSAGE);
      return;
    }
    let termsReceipt = receipt;
    if (!termsReceipt) {
      try {
        const viewed = await fetch('/api/account/terms/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
        const data = await viewed.json();
        if (viewed.ok && data.receipt) {
          termsReceipt = data.receipt;
          setReceipt(data.receipt);
        }
      } catch {
        termsReceipt = '';
      }
    }
    if (!termsReceipt) {
      setStatus('Open the Terms of Use link, then try again.');
      return;
    }
    if (form.get('consumerAttestation') !== 'yes') {
      setStatus('Confirm that you are a consumer looking to buy or sell real estate for personal use, and that you agree to the VOW Terms of Use.');
      return;
    }
    setPending(true);
    setStatus('');
    const formKey = 'registration:' + sourcePage;
    const tracking = inquiryFields(formKey, { sourcePage, inquiry_path: 'registration', city: area, assetClass: asset, kind: 'registration' });
    try {
      const response = await fetch('/api/account/register/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          phone: form.get('phone'),
          password: form.get('password'),
          termsAccepted: form.get('terms') === 'yes',
          privacyAccepted: form.get('privacy') === 'yes',
          bonaFideInterest: form.get('bonaFide') === 'yes',
          consumerAttestation: form.get('consumerAttestation') === 'yes',
          relationshipAcknowledged: form.get('relationship') === 'yes',
          marketingConsent: form.get('marketing') === 'yes',
          termsReceipt,
          city: area,
          asset,
          sourcePage: tracking.sourcePage,
          inquiry_id: tracking.inquiry_id,
          first_discovery: tracking.first_discovery,
          current_inquiry: tracking.current_inquiry,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The account was not created.');
      finishInquiry(formKey);
      const created = String(form.get('email') || '').trim().toLowerCase();
      const teamAccount = created.endsWith('@primebrokerage.ca');
      if (!preview && !teamAccount) reportNamedEvent('sign_up', { source_page: '/account/' });
      setStep('check');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The account was not created.');
    } finally {
      setPending(false);
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview) {
      setStatus('Preview only. No password was saved.');
      return;
    }
    const password = new FormData(event.currentTarget).get('password');
    setPending(true);
    setStatus('');
    try {
      const response = await fetch('/api/account/password/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'The password was not saved.');
      setStatus('Password saved.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The password was not saved.');
    } finally {
      setPending(false);
    }
  }

  if (step === 'welcome') {
    return (
      <div className="account-welcome account-dashboard" data-account-preview="welcome">
        <h1>Your email is verified</h1>
        <p>You can see sold prices nearby and save homes. Saved searches ask PRIME to watch an area. They do not send automated listing emails.</p>
        <div className="account-member-grid">
          <SavedHomes preview={preview === 'welcome'} />
          <SavedSearches preview={preview === 'welcome'} />
          <section className="price-alerts" data-price-alerts="true">
            <h2>Price alerts</h2>
            <div className="saved-empty">
              <p>Ask a PRIME specialist to watch a search. Follow-up is personal. The watch does not send automated listing emails.</p>
              <a className="button" href="/alerts/">Watch a search</a>
            </div>
          </section>
        </div>
        <form className="inquiry-form" onSubmit={savePassword}>
          <h2>Change your password</h2>
          <p>You are signed in. You can change the password you chose when you registered. Use 8 to 128 characters. It lasts 90 days.</p>
          <label className="field"><span>New password</span><input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
          <button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save password'}</button>
          {status ? <p role="status">{status}</p> : null}
        </form>
        <p><a className="button" href="/grand-bend/residential/">Back to the area pages</a></p>
      </div>
    );
  }

  if (step === 'check') {
    return (
      <div className="account-welcome">
        <h1>Check your email</h1>
        <p>Open the verification link to see sold home prices. The link expires in 30 minutes.</p>
      </div>
    );
  }

  return (
    <div className="account-desk" data-account-preview={preview || undefined} data-account-tab={tab}>
      <div className="account-tabs" role="tablist" aria-label="Account">
        <button type="button" role="tab" id="account-tab-create" aria-controls="account-panel-create" aria-selected={tab === 'create'} className={tab === 'create' ? 'is-current' : ''} onClick={() => chooseTab('create')}>Create free account</button>
        <button type="button" role="tab" id="account-tab-signin" aria-controls="account-panel-signin" aria-selected={tab === 'signin'} className={tab === 'signin' ? 'is-current' : ''} onClick={() => chooseTab('signin')}>Sign in</button>
      </div>
      {tab === 'signin' ? (
        <div id="account-panel-signin" role="tabpanel" aria-labelledby="account-tab-signin">
          <h1>Sign in to your account</h1>
          <p>Returning home buyers and sellers, and PRIME team members with a @primebrokerage.ca email, both sign in here with their email. There is no separate portal.</p>
          <h2>Sign in with a one-time email link</h2>
          <MagicLink preview={preview !== ''} />
        </div>
      ) : (
        <div id="account-panel-create" role="tabpanel" aria-labelledby="account-tab-create">
          <h1>Create a free account</h1>
          <p>See sold prices nearby and save homes. Active listings stay open without an account.</p>
          <p><a href="/alerts/">Watch a search</a></p>
          {step === 'terms' ? (
            <section className="account-terms" data-account-step="terms">
              <h2>VOW terms of use</h2>
              <pre>{terms}</pre>
              <button type="button" onClick={() => setStep('signup')}>Back to sign up</button>
            </section>
          ) : null}
          <h2>New account</h2>
          <form className="inquiry-form" onSubmit={register}>
            <label className="field"><span>Name</span><input name="name" required autoComplete="name" maxLength={160} defaultValue={preview ? 'Preview' : ''} /></label>
            <label className="field"><span>Email</span>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                maxLength={254}
                defaultValue={preview ? 'preview@example.invalid' : ''}
                onInput={event => warnBrokerageEmail(event.currentTarget.value)}
                onBlur={event => warnBrokerageEmail(event.currentTarget.value)}
              />
            </label>
            {emailHint ? <p className="account-email-hint" role="status">{emailHint}</p> : null}
            <label className="field"><span>Phone (optional)</span><input name="phone" type="tel" autoComplete="tel" maxLength={20} /></label>
            <p>Choose a password of 8 to 128 characters. We email a link to confirm your address.</p>
            <label className="field"><span>Password</span><input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required={preview === ''} /></label>
            <fieldset className="consent-block account-consent">
              <legend>Required agreements</legend>
              <p><a href="/vow-terms/" target="_blank" rel="noopener noreferrer" onClick={() => { void recordTerms(); }}>Terms of Use</a></p>
              <label className="check" htmlFor="accept-terms"><input id="accept-terms" name="terms" type="checkbox" value="yes" required={preview === ''} /><span>Accept Terms of Service</span></label>
              <label className="check"><input name="privacy" type="checkbox" value="yes" required={preview === ''} /><span>I have read the <a href="/prime-privacy-policy/">privacy policy</a> and consent to that use, including sharing with PropTx for an audit.</span></label>
              <label className="check"><input name="bonaFide" type="checkbox" value="yes" required={preview === ''} /><span>I&apos;m genuinely interested in buying, selling or leasing property, and I will not use this information for another purpose.</span></label>
              <label className="check"><input name="relationship" type="checkbox" value="yes" required={preview === ''} /><span>I acknowledge that a lawful broker-consumer relationship with PRIME exists for this search. It is not a representation agreement and it creates no financial obligation.</span></label>
              <label className="check"><input name="consumerAttestation" type="checkbox" value="yes" required={preview === ''} /><span>I confirm I am a consumer looking to buy or sell real estate for personal use, not a competing real estate licensee scraping data, and I agree to the VOW Terms of Use.</span></label>
            </fieldset>
            <label className="check"><input name="marketing" type="checkbox" value="yes" /><span>Email me occasional market updates. This is separate from the terms, and I can unsubscribe at any time.</span></label>
            <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Create free account'}</button>
            <p className="what-next">A PRIME specialist reviews your request and follows up within one business day.</p>
            {status ? <p role="status">{status}</p> : null}
          </form>
        </div>
      )}
    </div>
  );
}

function MagicLink({ preview }: { preview: boolean }) {
  const [status, setStatus] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview) {
      setStatus('Preview only. No email was sent.');
      return;
    }
    const email = new FormData(event.currentTarget).get('email');
    const response = await fetch('/api/account/magic/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await response.json().catch(() => ({}));
    setStatus(response.ok ? 'If that email has a current account, a sign-in link is on its way. After 90 days you renew the password, open the terms again, and confirm your email before sold information is shown.' : (data.error || 'The link could not be sent.'));
  }
  return (
    <form className="inquiry-form" onSubmit={submit}>
      <label className="field"><span>Email</span><input name="email" type="email" required maxLength={254} /></label>
      <button type="submit">Email me a sign-in link</button>
      {status ? <p role="status">{status}</p> : null}
    </form>
  );
}
