const PHONE = 'tel:+15194739992';

export function MobileActionBar({
  alertsHref = '#specialist',
  primaryLabel = 'Ask',
}: {
  alertsHref?: string;
  valueHref?: string;
  primaryLabel?: string;
}) {
  return (
    <nav className="page-mobile-actions" aria-label="Page actions" data-cta-group="mobile">
      <a data-cta="primary" href={alertsHref}>{primaryLabel}</a>
      <a data-cta="secondary" href={PHONE}>Call 519 473 9992</a>
    </nav>
  );
}
