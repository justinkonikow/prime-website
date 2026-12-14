'use client';

import { useEffect } from 'react';

export function AccountActivity() {
  useEffect(() => {
    const url = '/api/account/activity/';
    if (typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon(url);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1500);
    fetch(url, { method: 'POST', keepalive: true, signal: controller.signal }).catch(() => {});
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
