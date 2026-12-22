'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { captureVisit, readConsentFromBrowser, restoreFirstDiscovery } from '../lib/inquiry-client.mjs';
import { marketingCookiesAllowed } from '../lib/tracking-policy.mjs';
import { reportFormStart, reportPhoneClick } from './report-lead';
import { WEBSITE_PHONE_TEL } from '../lib/site-config';

function cookieValue(name: string) {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : '';
}

export function TrackingBridge({ publicSite = false }: { publicSite?: boolean }) {
  const path = usePathname() || '/';

  useEffect(() => {
    const win = window as Window & { __primePublic?: boolean; __primeWebsiteTel?: string };
    win.__primePublic = publicSite;
    win.__primeWebsiteTel = WEBSITE_PHONE_TEL;
    const consent = readConsentFromBrowser(window);
    restoreFirstDiscovery({
      storage: window.sessionStorage,
      cookieValue: cookieValue('prime_first_discovery'),
      consent,
    });
    captureVisit({
      storage: window.sessionStorage,
      pathname: window.location.pathname,
      search: window.location.search,
      referrer: document.referrer,
      consent,
      cookieWriter: marketingCookiesAllowed(consent)
        ? (name: string, value: unknown) => {
            document.cookie = name + '=' + encodeURIComponent(JSON.stringify(value)) + '; Path=/; SameSite=Lax';
          }
        : undefined,
    });
  }, [path, publicSite]);

  useEffect(() => {
    function onFocus(event: FocusEvent) {
      const target = event.target instanceof Element ? event.target : null;
      const form = target ? target.closest('form') : null;
      if (!form) return;
      const key = form.getAttribute('id') || form.getAttribute('class') || path;
      reportFormStart(key, path);
    }
    function onClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target : null;
      const node = target ? target.closest('a') : null;
      const href = node ? node.getAttribute('href') || '' : '';
      if (!href.startsWith('tel:')) return;
      if ((window as Window & { __primeAnalyticsBound?: boolean }).__primeAnalyticsBound) return;
      reportPhoneClick(href, path, WEBSITE_PHONE_TEL);
    }
    document.addEventListener('focusin', onFocus);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('click', onClick);
    };
  }, [path]);

  return null;
}
