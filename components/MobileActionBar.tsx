'use client';

import { useEffect, useState } from 'react';

const PHONE = 'tel:+15194739992';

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
      <span className="mobile-call">
        <a data-cta="secondary" href={PHONE}>Call</a>
        <a className="mobile-mail" href="mailto:info@primebrokerage.ca">Email</a>
      </span>
    </nav>
  );
}
