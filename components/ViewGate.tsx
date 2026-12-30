'use client';

import { useEffect, useState } from 'react';

function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function ViewGate() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const seen = Number(sessionStorage.getItem('prime-detail-views') || '0') + 1;
      sessionStorage.setItem('prime-detail-views', String(seen));
      const dismissed = localStorage.getItem('prime-gate-day') || '';
      if (seen >= 3 && dismissed !== today()) setOpen(true);
    } catch {
      setOpen(false);
    }
  }, []);

  function dismiss() {
    try { localStorage.setItem('prime-gate-day', today()); } catch { /* the listing stays available */ }
    setOpen(false);
  }

  if (!open) return null;
  return (
    <div className="account-modal" role="dialog" aria-labelledby="account-modal-title">
      <div className="account-modal-card">
        <h2 id="account-modal-title">Create a free account</h2>
        <p>Save homes and see sold prices. Active listings stay open either way.</p>
        <p><a className="button" href="/account/?intent=save">Create a free account</a></p>
        <button type="button" onClick={dismiss}>Not now</button>
      </div>
    </div>
  );
}
