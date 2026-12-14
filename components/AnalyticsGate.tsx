'use client';

import { analyticsBootstrap } from '../lib/analytics-snippet.mjs';

export function AnalyticsGate({ id, debug = false }: { id: string; debug?: boolean }) {
  const script = analyticsBootstrap({ id, debug });
  return (
    <>
      <script async src={'https://www.googletagmanager.com/gtag/js?id=' + id} />
      <script dangerouslySetInnerHTML={{ __html: script }} />
    </>
  );
}
