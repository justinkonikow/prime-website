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
      <a href={alertsHref}>Get alerts</a>
      <a href={PHONE}>Contact PRIME</a>
      <a href={valueHref}>Value my property</a>
    </nav>
  );
}
