'use client';

import { useEffect, useState } from 'react';
import { analyticsBootstrap } from '../lib/analytics-snippet.mjs';
import { readConsentFromBrowser } from '../lib/inquiry-client.mjs';

export function AnalyticsGate({ id, debug = false }: { id: string; debug?: boolean }) {
  const [granted, setGranted] = useState(false);
  useEffect(() => {
    const sync = () => setGranted(readConsentFromBrowser(window) === 'granted');
    sync();
    window.addEventListener('prime-consent-change', sync);
    return () => window.removeEventListener('prime-consent-change', sync);
  }, []);
  if (!granted) return null;
  const script = analyticsBootstrap({ id, debug });
  return (
    <>
      <script async src={'https://www.googletagmanager.com/gtag/js?id=' + id} />
      <script dangerouslySetInnerHTML={{ __html: script }} />
    </>
  );
}
