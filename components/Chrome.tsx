'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CredibilityBanner } from './CredibilityBanner';
import { WEBSITE_PHONE_DISPLAY, WEBSITE_PHONE_TEL } from '../lib/site-config';

const LINKS = [
  ['/buyers', 'Buy'],
  ['/sellers', 'Sell'],
  ['/communities', 'Areas'],
  ['/featured-listings', 'Featured Listings'],
  ['/our-team', 'Our Team'],
  ['/about', 'About'],
  ['/contact-us', 'Contact'],
];

const MENU_BROWSE = [
  ['/listings/', 'Search Homes'],
  ['/featured-listings/', 'Featured Listings'],
  ['/listings/?view=map', 'Map Search'],
  ['/communities/', 'Popular Areas'],
  ['/buyers/', 'Buyers'],
  ['/sellers/', 'Sellers'],
];

const MENU_PRIME = [
  ['/home-valuation/', 'Home Valuation'],
  ['/our-team/', 'Our Team'],
  ['/about/', 'About PRIME'],
  ['/accreditations/', 'Accreditations'],
  ['/contact-us/', 'Contact'],
];

const FOOTER = [
  ['Popular areas', [['Byron', '/london/byron/'], ['Grand Bend', '/grand-bend/'], ['Bayfield', '/bayfield/'], ['Waterfront', '/waterfront/'], ['More areas', '/communities'], ['Listings', '/listings'], ['Featured Listings', '/featured-listings'], ['Watch a search', '/alerts'], ['New homes & developments', '/new-development']]],
  ['Sell', [['Home valuation', '/home-valuation'], ["Seller's playbook", '/sellers']]],
  ['Apply', [['Apply to PRIME', '/join'], ['The platform', '/join#platform'], ['Media', '/join#media'], ['Agent sold search', '/sold']]],
  ['Read', [['About PRIME', '/about'], ['Media, awards and recognition', '/accreditations/'], ['Market Insights', '/market-insights'], ['PRIME blog', '/blog'], ['Contact PRIME', '/contact-us'], ['Privacy policy', '/privacy-policy/'], ['Terms of use', '/vow-terms']]],
];

const MOBILE = [
  ['/', 'Home', 'M3 11l9-8 9 8M5 9.5V21h14V9.5'],
  ['/communities', 'Communities', 'M4 6h16M4 12h16M4 18h16'],
  ['/listings', 'Listings', 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.5-4.5'],
  ['/home-valuation', 'Sell', 'M3 21V8l9-5 9 5v13M9 21v-7h6v7'],
  ['/our-team', 'Team', 'M4 21v-2a4 4 0 014-4h4a4 4 0 014 4v2M10 11a4 4 0 100-8 4 4 0 000 8z'],
];

const CONTENT_ROUTES = new Set(['about', 'accreditations', 'join', 'sellers', 'buyers', 'account', 'alerts', 'contact-us', 'contact', 'our-team', 'agents', 'blog', 'market-insights', 'new-development', 'testimonials', 'vow-terms', 'prime-privacy-policy', 'privacy-policy', 'privacy', 'sold', 'unsubscribe', 'home-valuation', 'commercial', 'investing']);
const SEARCH_ROUTES = new Set(['listings', 'featured-listings', 'communities', 'waterfront', 'farms', 'recreational']);

export function contextBar(pathname: string) {
  const path = (pathname || '/').split('?')[0];
  if (path.startsWith('/investing')) {
    return { href: '/contact-us/', label: 'Talk with an investment specialist' };
  }
  if (path.includes('commercial')) {
    return { href: '/contact-us/', label: 'Talk with a commercial specialist' };
  }
  if (path.startsWith('/farms')) {
    return { href: '/farms/#area-alert', label: 'Talk with a farm specialist' };
  }
  const head = path.split('/').filter(Boolean)[0] || '';
  if (SEARCH_ROUTES.has(head) || (head && !CONTENT_ROUTES.has(head))) {
    return { href: '/alerts/', label: 'Ask PRIME to watch' };
  }
  return { href: '/home-valuation/', label: "What's my home worth?" };
}

export function Chrome({ children, notices = null }: { children: React.ReactNode; notices?: React.ReactNode }) {
  const path = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const [accountLabel, setAccountLabel] = useState('Log in / Create account');
  useEffect(() => {
    let live = true;
    fetch('/api/account/session/', { headers: { accept: 'application/json' } })
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        if (live && data && data.signedIn) setAccountLabel('My account');
      })
      .catch(() => {});
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (/^\/listings\/[^/]+/.test(path)) return;
    const head = path.split('/').filter(Boolean)[0] || '';
    const listish = head === 'listings' || (head && !CONTENT_ROUTES.has(head));
    if (!listish) return;
    try { sessionStorage.setItem('prime-list-return', path + window.location.search); } catch { /* storage can be blocked */ }
  }, [path]);
  const year = new Date().getFullYear();
  const bare = path.length > 1 ? path.replace(/\/$/, '') : path;
  const top = bare.startsWith('/agents') || bare.startsWith('/our-team')
    ? ['MEET THE PRIME TEAM', 'PRIME REAL ESTATE BROKERAGE']
    : path.startsWith('/join')
      ? ['SOUTHWESTERN ONTARIO · PRIME REAL ESTATE, BROKERAGE', `APPLY TO PRIME · ${year}`]
      : path.startsWith('/about')
        ? ['MORE THAN A BROKERAGE · A REAL ESTATE PLATFORM', 'ABOUT PRIME']
        : null;
  const bar = contextBar(path);
  const current = (href: string) => {
    const target = href.length > 1 ? href.replace(/\/$/, '') : href;
    return target === '/' ? bare === '/' : bare === target || bare.startsWith(target + '/');
  };

  return (
    <div className="prime-app-shell">
      <a className="prime-skip-link" href="#main">Skip to content</a>
      <div className="topbar">
        <span className="topbar-lead">{top ? top[0] : 'MORE THAN A BROKERAGE · A REAL ESTATE PLATFORM'}</span>
        {bare === '/' ? null : <Link href="/contact-us/">Can&apos;t find it? Ask PRIME</Link>}
      </div>
      <div className="site-chrome">
      <nav className="prime-nav" aria-label="Main navigation">
        <Link href="/" aria-label="PRIME Real Estate home"><img src="/shared/assets/prime-logo-navy.png" alt="PRIME Real Estate" /></Link>
        <div id="primary-navigation-links" className={open ? 'nav-links open' : 'nav-links'}>
          {LINKS.map(([href, label]) => (
            <Link className="nav-desktop-link" key={href} href={href} aria-current={current(href) ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>
          ))}
          <p className="nav-menu-label">Browse</p>
          {MENU_BROWSE.map(([href, label]) => (
            <Link className="nav-menu-link" key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
          ))}
          <p className="nav-menu-label">PRIME</p>
          {MENU_PRIME.map(([href, label]) => (
            <Link className="nav-menu-link" key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
          ))}
          <Link className="nav-menu-account" href="/account" onClick={() => setOpen(false)}>{accountLabel === 'My account' ? 'My account' : 'Log in / Create account'}</Link>
          <div className="nav-menu-actions">
            <a className="btn btn--secondary" href={'tel:' + WEBSITE_PHONE_TEL}>Call {WEBSITE_PHONE_DISPLAY}</a>
            <a className="btn btn--secondary" href="mailto:info@primebrokerage.ca">Email</a>
          </div>
        </div>
        <Link className="nav-account" href="/account">
          <span className="nav-account-full">{accountLabel === 'My account' ? 'My account' : 'Sign in'}</span>
          <span className="nav-account-short">{accountLabel === 'My account' ? 'My account' : 'Sign in'}</span>
        </Link>
        <button type="button" className="menu-toggle" aria-expanded={open} aria-controls="primary-navigation-links" aria-label={open ? 'Close' : 'Menu'} onClick={() => setOpen(value => !value)}>{open ? 'Close ×' : 'Menu'}</button>
      </nav>
      </div>
      {bare === '/' ? <CredibilityBanner /> : null}
      <nav className="site-actions" aria-label="Key actions">
        <Link href="/home-valuation/">Home valuation</Link>
        <a href={'tel:' + WEBSITE_PHONE_TEL}>Call</a>
        <a href="mailto:info@primebrokerage.ca">Email</a>
      </nav>
      <span id="main" tabIndex={-1} />
      {children}
      <footer className="site-footer">
        <div className="footer-grid">
          <div>
            <img src="/shared/assets/prime-logo-white.png" alt="PRIME Real Estate Brokerage" />
            <p className="footer-blurb">More than a brokerage, a real estate platform.<br />PRIME Real Estate Brokerage<br />302-200 Villagewalk Boulevard, London, ON N5X 0A6</p>
          </div>
          {FOOTER.map(([heading, links]) => (
            <div className="footer-col" key={String(heading)}>
              <div className="footer-heading">{heading}</div>
              <div className="footer-links">
                {(links as [string, string][]).map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
              </div>
            </div>
          ))}
        </div>
        <p className="footer-reco"><a href="https://infoguide.reco.on.ca/" target="_blank" rel="noopener noreferrer">Read the RECO Information Guide</a> to understand working with a real estate agent.</p>
        <div className="footer-rule" />
        <div className="footer-mls">
          <div className="footer-heading">Listing information</div>
          <p>Listing information is courtesy of the listing brokerage.</p>
          {notices}
        </div>
        <div className="footer-base">
          <span>primebrokerage.ca · <a href={'tel:' + WEBSITE_PHONE_TEL}>{WEBSITE_PHONE_DISPLAY}</a> · <a href="mailto:info@primebrokerage.ca">info@primebrokerage.ca</a></span>
          <span>© {year} PRIME Real Estate Brokerage</span>
        </div>
      </footer>
      <nav className={bare.startsWith('/home-valuation') ? 'context-bar is-compact' : 'context-bar'} aria-label="Page actions">
        {bare.startsWith('/home-valuation') ? null : <Link href={bar.href}>{bar.label}</Link>}
        <a href={'tel:' + WEBSITE_PHONE_TEL}>Call</a>
        <a href="mailto:info@primebrokerage.ca">Email</a>
      </nav>
      <nav className="proto-mobile-bar" aria-label="Mobile">
        {MOBILE.map(([href, label, icon]) => (
          <Link key={label} href={href}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1B2562" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
