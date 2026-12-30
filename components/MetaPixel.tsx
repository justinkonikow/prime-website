'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { readConsentFromBrowser } from '../lib/inquiry-client.mjs';

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
    _fbq?: unknown;
    __primeMetaPixelId?: string;
    __primeMetaPixelInits?: number;
    __primeMetaLeadIds?: string[];
  }
}

function consentGranted() {
  return readConsentFromBrowser(window) === 'granted';
}

function loadPixel(id: string) {
  if (!id || window.__primeMetaPixelId === id) return;
  if (typeof window.fbq !== 'function') {
    const stub = function (...args: unknown[]) {
      if (stub.callMethod) stub.callMethod(...args);
      else stub.queue.push(args);
    } as NonNullable<Window['fbq']> & { queue: unknown[]; loaded: boolean; version: string; push: unknown };
    stub.queue = [];
    stub.loaded = true;
    stub.version = '2.0';
    stub.push = stub;
    window.fbq = stub;
    window._fbq = stub;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    script.dataset.primeMetaPixel = '1';
    document.head.appendChild(script);
  }
  window.fbq?.('init', id);
  window.__primeMetaPixelId = id;
  window.__primeMetaPixelInits = (window.__primeMetaPixelInits || 0) + 1;
}

export function trackMetaLead(eventId: string) {
  if (!eventId || !consentGranted() || typeof window.fbq !== 'function' || !window.__primeMetaPixelId) return false;
  window.__primeMetaLeadIds = window.__primeMetaLeadIds || [];
  if (window.__primeMetaLeadIds.includes(eventId)) return false;
  window.__primeMetaLeadIds.push(eventId);
  window.fbq('track', 'Lead', {}, { eventID: eventId });
  return true;
}

export function MetaPixel() {
  const pathname = usePathname() || '/';
  const [pixelId, setPixelId] = useState('');
  const [granted, setGranted] = useState(false);
  const lastPath = useRef('');

  useEffect(() => {
    let live = true;
    fetch('/api/meta-pixel/', { headers: { accept: 'application/json' } })
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        if (live && data && typeof data.id === 'string') setPixelId(data.id.trim());
      })
      .catch(() => {});
    const sync = () => setGranted(consentGranted());
    sync();
    window.addEventListener('prime-consent-change', sync);
    return () => {
      live = false;
      window.removeEventListener('prime-consent-change', sync);
    };
  }, []);

  useEffect(() => {
    if (!pixelId || !granted) return;
    loadPixel(pixelId);
    const pageKey = pathname;
    if (lastPath.current === pageKey || (window as Window & { __primeMetaPageView?: string }).__primeMetaPageView === pageKey) return;
    lastPath.current = pageKey;
    (window as Window & { __primeMetaPageView?: string }).__primeMetaPageView = pageKey;
    window.fbq?.('track', 'PageView');
  }, [pixelId, granted, pathname]);

  return null;
}

export function ThanksLead({ eventId }: { eventId: string }) {
  useEffect(() => {
    if (!eventId) return;
    const fire = () => { trackMetaLead(eventId); };
    fire();
    window.addEventListener('prime-consent-change', fire);
    const timer = window.setInterval(fire, 400);
    const stop = window.setTimeout(() => window.clearInterval(timer), 4000);
    return () => {
      window.removeEventListener('prime-consent-change', fire);
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, [eventId]);
  return null;
}
