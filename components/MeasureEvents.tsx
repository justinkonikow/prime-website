'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

export function MeasureEvents() {
  const path = usePathname() || '/';
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target : null;
      const node = target ? target.closest('a') : null;
      const href = node ? node.getAttribute('href') || '' : '';
      if (!href.startsWith('tel:')) return;
      const body = JSON.stringify({ type: 'call_tap', sourcePage: path });
      fetch('/api/measure/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    }
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [path]);
  return null;
}
