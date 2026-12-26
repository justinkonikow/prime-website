'use client';

import { useEffect, useState } from 'react';

export function VowAccountBar() {
  const [note, setNote] = useState('');
  const [role, setRole] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/account/session/', { credentials: 'same-origin' })
      .then(response => response.json())
      .then(data => {
        if (cancelled) return;
        if (data?.revoked) {
          setRole('revoked');
          setNote('Account access revoked. Contact PRIME if you believe this is a mistake.');
          return;
        }
        if (data?.signedIn && data?.role === 'prime_agent') {
          setRole('prime_agent');
          setNote('You are signed in with a PRIME team account. Heavy CMA and comparable pulling stays in PropTx Matrix.');
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  if (!note) return null;
  return (
    <p className="vow-internal-note" data-vow-role={role} role={role === 'revoked' ? 'alert' : 'status'}>
      {note}
    </p>
  );
}
