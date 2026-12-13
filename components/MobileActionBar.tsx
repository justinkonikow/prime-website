const PHONE = 'tel:+15194739992';

export function MobileActionBar({
  alertsHref = '#area-alert',
  valueHref = '/home-valuation/',
}: {
  alertsHref?: string;
  valueHref?: string;
}) {
  return (
    <nav className="page-mobile-actions" aria-label="Page actions">
      <a href={alertsHref}>Watch this</a>
      <a href={PHONE}>Call 519 473 9992</a>
      <a href={valueHref}>Value my property</a>
    </nav>
  );
}
