'use client';

import { useState } from 'react';

export default function UnsubscribePage() {
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setStatus('');
    try {
      const response = await fetch('/api/unsubscribe/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: form.get('email') }),
      });
      const data = await response.json();
      setStatus(response.ok && data.ok ? 'The PRIME team will stop market updates to that email.' : (data.error || 'Call 519-473-9992.'));
    } catch {
      setStatus('Call 519-473-9992 or email info@primebrokerage.ca.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="page narrow unsubscribe-page">
      <h1>Unsubscribe</h1>
      <p>PRIME Real Estate Brokerage will stop market updates to the email address you enter. A confirmation of a request you already sent is separate from those updates.</p>
      <form className="inquiry-form" onSubmit={submit}>
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
        <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Unsubscribe'}</button>
      </form>
      {status ? <p role="status">{status}</p> : null}
      <p><a href="tel:+15194739992">Call 519-473-9992</a></p>
    </main>
  );
}
