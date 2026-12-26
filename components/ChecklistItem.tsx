'use client';

import { useEffect, useState } from 'react';

export function ChecklistItem({ text }: { text: string }) {
  const [checked, setChecked] = useState(false);
  const storageKey = 'prime-checklist:' + text;

  useEffect(() => {
    try {
      setChecked(window.localStorage.getItem(storageKey) === '1');
    } catch {
      setChecked(false);
    }
  }, [storageKey]);

  function toggle(next: boolean) {
    setChecked(next);
    try {
      window.localStorage.setItem(storageKey, next ? '1' : '0');
    } catch {
      /* Private mode can block storage. The checkbox still toggles for this visit. */
    }
  }

  return (
    <label className={checked ? 'check-item is-checked' : 'check-item'}>
      <input type="checkbox" checked={checked} onChange={event => toggle(event.target.checked)} />
      <span>{text}</span>
    </label>
  );
}
