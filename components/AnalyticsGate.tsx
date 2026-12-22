'use client';

import { useEffect, useState } from 'react';
import { analyticsBootstrap } from '../lib/analytics-snippet.mjs';
import { readConsentFromBrowser } from '../lib/inquiry-client.mjs';

export function AnalyticsGate({ id, debug = false }: { id: string; debug?: boolean }) {
  const [granted, setGranted] = useState(false);
  useEffect(() => {
    setGranted(readConsentFromBrowser(window) === 'granted');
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
