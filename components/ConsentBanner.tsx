'use client';

import { useEffect, useState } from 'react';
import { consentChoicePending } from '../lib/tracking-policy.mjs';

function writeConsent(value: 'granted' | 'denied') {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = 'prime_consent=' + value + '; Path=/; Max-Age=31536000; SameSite=Lax' + secure;
  (window as Window & { __primeConsent?: string }).__primeConsent = value;
  window.dispatchEvent(new Event('prime-consent-change'));
}

export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(consentChoicePending(document.cookie));
  }, []);

  useEffect(() => {
    document.body.classList.toggle('has-consent-banner', visible);
    return () => document.body.classList.remove('has-consent-banner');
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="consent-banner" role="dialog" aria-labelledby="consent-banner-title" aria-describedby="consent-banner-copy">
      <div className="consent-banner-copy">
        <p id="consent-banner-title">Analytics cookies</p>
        <p id="consent-banner-copy">PRIME uses optional analytics cookies only if you accept. Inquiry forms still work if you decline.</p>
      </div>
      <div className="consent-banner-actions">
        <button type="button" className="btn btn--primary" onClick={() => { writeConsent('granted'); setVisible(false); }}>Accept</button>
        <button type="button" className="btn btn--secondary" onClick={() => { writeConsent('denied'); setVisible(false); }}>Decline</button>
      </div>
    </div>
  );
}
