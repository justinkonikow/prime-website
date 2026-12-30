'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CREDIBILITY_LOGOS } from '../lib/credibility.mjs';

function Row({ hidden }: { hidden?: boolean }) {
  return (
    <ul className={hidden ? 'credibility-row credibility-clone' : 'credibility-row'} aria-hidden={hidden ? 'true' : undefined}>
      {CREDIBILITY_LOGOS.filter(logo => logo.file !== 'mcgillivray-trusted.png').map(logo => (
        <li key={logo.file} className={logo.badge ? 'credibility-logo is-badge' : 'credibility-logo'}>
          <img
            src={'/shared/assets/credibility/' + logo.file}
            alt={hidden ? '' : logo.alt}
            className={logo.dark ? 'credibility-dark-ink' : undefined}
          />
        </li>
      ))}
    </ul>
  );
}

export function CredibilityBanner() {
  const [paused, setPaused] = useState(false);
  return (
    <section className="credibility-banner" data-paused={paused ? 'true' : 'false'} aria-label="As seen on, awards and partners">
      <Link href="/accreditations/" className="sr-only">AS SEEN ON · AWARDS · PARTNERS</Link>
      <Link href="/accreditations/" className="credibility-viewport" aria-label="Media, awards and recognition">
        <div className="credibility-track">
          <Row />
          <Row hidden />
        </div>
      </Link>
      <button type="button" className="credibility-pause" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
        {paused ? 'Play' : 'Pause'}
      </button>
    </section>
  );
}
