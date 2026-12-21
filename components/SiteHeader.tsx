import Link from 'next/link';

const links = [
  ['/buyers', 'Buy'],
  ['/sellers', 'Sell'],
  ['/listings', 'Listings'],
  ['/sold', 'Sold search'],
  ['/agents', 'Team'],
  ['/about', 'About'],
];

export function SiteHeader() {
  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <div className="topbar">
        <span>Southwestern Ontario · PRIME Real Estate, Brokerage</span>
        <a href="tel:+15194739992">519-473-9992</a>
      </div>
      <header className="site-header">
        <div className="nav-row">
          <Link href="/" className="brand">
            <img src="/shared/assets/prime-logo-white.png" alt="PRIME Real Estate Brokerage" />
          </Link>
          <nav className="nav-links" aria-label="Primary">
            {links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
            <Link className="button" href="/contact">Talk to PRIME</Link>
          </nav>
          <details className="menu">
            <summary>Menu</summary>
            {links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
            <Link href="/contact">Talk to PRIME</Link>
          </details>
        </div>
      </header>
    </>
  );
}
