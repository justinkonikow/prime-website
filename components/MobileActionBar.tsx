'use client';

import { useEffect, useState } from 'react';

import { WEBSITE_PHONE_TEL } from '../lib/site-config';

const PHONE = 'tel:' + WEBSITE_PHONE_TEL;

export function MobileActionBar({
  alertsHref = '#specialist',
  primaryLabel = 'Ask',
}: {
  alertsHref?: string;
  valueHref?: string;
  primaryLabel?: string;
}) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const target = document.querySelector('[data-hero-primary]');
    if (!target) {
      setShow(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting), { threshold: 0.15 });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return (
    <nav className="page-mobile-actions" aria-label="Page actions" data-cta-group="mobile" hidden={show ? undefined : true}>
      <a data-cta="primary" href={alertsHref}>{primaryLabel}</a>
      <a data-cta="secondary" href={PHONE}>Call</a>
      <a href="mailto:info@primebrokerage.ca">Email</a>
    </nav>
  );
}
