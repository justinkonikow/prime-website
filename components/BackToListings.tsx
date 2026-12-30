'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

function safePath(value: string) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('://')) return '';
  if (value.length > 240 || /[\s\\]/.test(value)) return '';
  return value;
}

export function BackToListings({ from = '' }: { from?: string }) {
  const provided = safePath(from);
  const [href, setHref] = useState(provided || '/listings/');
  useEffect(() => {
    if (provided) return;
    try {
      const saved = safePath(sessionStorage.getItem('prime-list-return') || '');
      if (saved) setHref(saved);
    } catch {
      /* storage can be blocked */
    }
  }, [provided]);
  return <Link href={href}>Back to listings</Link>;
}
