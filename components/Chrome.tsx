'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { WEBSITE_PHONE_DISPLAY, WEBSITE_PHONE_TEL } from '../lib/site-config';
import { ConsentBanner } from './ConsentBanner';
import { FooterInsidersSignup } from './FooterInsidersSignup';

const LINKS = [
  ['/buyers', 'Buy'],
  ['/sellers', 'Sell'],
  ['/communities', 'Areas'],
  ['/featured-listings', 'Featured Listings'],
  ['/our-team', 'Our Team'],
  ['/about', 'About'],
  ['/contact-us', 'Contact'],
  ['/find-an-agent/', 'Find an Agent'],
];

const MENU_BROWSE = [
  ['/listings/', 'Search Homes'],
  ['/featured-listings/', 'Featured Listings'],
  ['/listings/?view=map', 'Map Search'],
  ['/buyers/', 'Buyers'],
  ['/sellers/', 'Sellers'],
];

const MENU_AREAS = [
  ['/london/', 'London'],
  ['/elgin-county/', 'Elgin County'],
  ['/port-stanley/', 'Port Stanley'],
  ['/lambton-shores/', 'Lambton Shores'],
  ['/grand-bend/', 'Grand Bend'],
  ['/huron-county/', 'Huron County'],
  ['/sarnia/', 'Sarnia'],
  ['/communities/', 'All communities'],
];

const MENU_TYPES = [
  ['/residential/', 'Residential'],
  ['/waterfront/', 'Waterfront'],
  ['/featured-listings/', 'Luxury & Estates'],
  ['/recreational/', 'Recreational'],
  ['/farms/', 'Farms'],
  ['/vacant-land/', 'Vacant land'],
  ['/commercial/', 'Commercial'],
  ['/new-development/', 'New Development'],
];

const MENU_PRIME = [
  ['/home-valuation/', 'Home Valuation'],
  ['/our-team/', 'Our Team'],
  ['/about/', 'About PRIME'],
  ['/accreditations/', 'Accreditations'],
  ['/contact-us/', 'Contact'],
  ['/find-an-agent/', 'Find an Agent'],
];

const FOOTER = [
  ['Popular areas', [['London', '/london/'], ['Elgin County', '/elgin-county/'], ['Port Stanley', '/port-stanley/'], ['Lambton Shores', '/lambton-shores/'], ['Grand Bend', '/grand-bend/'], ['Huron County', '/huron-county/'], ['Sarnia', '/sarnia/'], ['More areas', '/communities']]],
  ['Property types', [['Residential', '/residential/'], ['Waterfront', '/waterfront/'], ['Luxury & Estates', '/featured-listings/'], ['Featured Listings', '/featured-listings'], ['Recreational', '/recreational/'], ['Farms', '/farms/'], ['Vacant land', '/vacant-land/'], ['Commercial', '/commercial/'], ['New Development', '/new-development/'], ['Listings', '/listings'], ['Watch a search', '/alerts']]],
  ['Sell', [['Home valuation', '/home-valuation'], ["Seller's playbook", '/sellers']]],
  ['Apply', [['Apply to PRIME', '/join'], ['The platform', '/join#platform'], ['Media', '/join#media'], ['Agent sold search', '/sold']]],
  ['Read', [['About PRIME', '/about'], ['Media, awards and recognition', '/accreditations/'], ['Market Insights', '/market-insights'], ['PRIME blog', '/blog'], ['Contact PRIME', '/contact-us'], ['Find an Agent', '/find-an-agent/'], ['Privacy policy', '/privacy-policy/'], ['Terms of use', '/vow-terms']]],
];

const MOBILE = [
  ['/', 'Home', 'M3 11l9-8 9 8M5 9.5V21h14V9.5'],
  ['/communities', 'Communities', 'M4 6h16M4 12h16M4 18h16'],
  ['/listings', 'Listings', 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.5-4.5'],
  ['/home-valuation', 'Sell', 'M3 21V8l9-5 9 5v13M9 21v-7h6v7'],
  ['/our-team', 'Team', 'M4 21v-2a4 4 0 014-4h4a4 4 0 014 4v2M10 11a4 4 0 100-8 4 4 0 000 8z'],
];

const CONTENT_ROUTES = new Set(['about', 'accreditations', 'join', 'sellers', 'buyers', 'account', 'alerts', 'contact-us', 'contact', 'our-team', 'agents', 'blog', 'market-insights', 'market-report', 'insiders', 'new-development', 'testimonials', 'vow-terms', 'prime-privacy-policy', 'privacy-policy', 'privacy', 'sold', 'unsubscribe', 'home-valuation', 'commercial', 'investing', 'seller-prep-checklist', 'buyer-checklist', 'find-an-agent']);
const SEARCH_ROUTES = new Set(['listings', 'featured-listings', 'communities', 'farms']);

function shortBarLabel(label: string) {
  if (label === 'Ask PRIME to watch') return 'Watch';
  if (label === "What's my home worth?") return 'Value';
  if (label === 'Talk to a specialist') return 'Talk';
  if (label === 'Book a consultation') return 'Consult';
  if (label === 'Talk with an investment specialist') return 'Talk';
  if (label === 'Talk with a commercial specialist') return 'Talk';
  if (label === 'Talk with a farm specialist') return 'Talk';
  if (label === 'Request VIP access') return 'VIP';
  if (label === 'Apply to join') return 'Apply';
  return label;
}

function BarIcon({ name }: { name: 'bell' | 'spark' | 'phone' | 'mail' | 'calendar' | 'chat' | 'home' | 'search' }) {
  const paths: Record<string, string> = {
    bell: 'M6 9a6 6 0 1112 0c0 7 3 7 3 7H3s3 0 3-7M10 19a2 2 0 004 0',
    spark: 'M12 3l1.6 5.2L19 10l-5.4 1.8L12 17l-1.6-5.2L5 10l5.4-1.8L12 3z',
    phone: 'M7 3h3l1.5 4-2 1.5a12 12 0 006 6L17 13l4 1.5V18a2 2 0 01-2 2A16 16 0 015 5a2 2 0 012-2z',
    mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
    calendar: 'M7 4v3M17 4v3M4 9h16M6 6h12a2 2 0 012 2v11H4V8a2 2 0 012-2z',
    chat: 'M5 6h14v9H8l-3 3V6z',
    home: 'M4 11l8-7 8 7v9H4z',
    search: 'M11 5a6 6 0 100 12 6 6 0 000-12zM20 20l-3.5-3.5',
  };
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={paths[name]} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function contextBar(pathname: string) {
  const path = (pathname || '/').split('?')[0];
  if (path.startsWith('/join')) {
    return { href: '/join/#application', label: 'Apply to join' };
  }
  if (path.startsWith('/seller-prep-checklist')) {
    return { href: '/home-valuation/', label: "What's my home worth?" };
  }
  if (path.startsWith('/recreational')) {
    return { href: '/recreational/#area-alert', label: 'Talk to a specialist' };
  }
  if (path.startsWith('/waterfront')) {
    return { href: '/waterfront/#area-alert', label: 'Talk to a specialist' };
  }
  if (path === '/new-development' || path === '/new-development/') {
    return { href: '/new-development/#vip-access', label: 'Request VIP access' };
  }
  if (path.startsWith('/new-development/')) {
    const base = path.endsWith('/') ? path : path + '/';
    return { href: base + '#inquiry', label: 'Request VIP access' };
  }
  if (path.startsWith('/investing')) {
    return { href: '/contact-us/', label: 'Talk with an investment specialist' };
  }
  if (path.includes('commercial')) {
    return { href: '/contact-us/', label: 'Talk with a commercial specialist' };
  }
  if (path.startsWith('/farms')) {
    return { href: '/farms/#area-alert', label: 'Talk with a farm specialist' };
  }
  if (path.startsWith('/luxury') || path.startsWith('/estates')) {
    return { href: path.startsWith('/estates') ? '/estates/#area-alert' : '/luxury/#area-alert', label: 'Talk to a specialist' };
  }
  if (path.startsWith('/agents/') || /^\/our-team\/[^/]+/.test(path)) {
    return { href: '#agent-contact', label: 'Book a consultation' };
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
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const previousBody = document.body.style.overflow;
    const previousHtml = document.documentElement.style.overflow;
    const shell = document.querySelector('.prime-app-shell') as HTMLElement | null;
    const previousShell = shell?.style.overflow ?? '';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    if (shell) shell.style.overflow = 'hidden';
    const first = [...document.querySelectorAll('.nav-links.open a, .nav-links.open button')].find(node => {
      const el = node as HTMLElement;
      return el.offsetParent !== null && getComputedStyle(el).display !== 'none';
    }) as HTMLElement | undefined;
    first?.focus();
    return () => {
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousHtml;
      if (shell) shell.style.overflow = previousShell;
    };
  }, [open]);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    const syncFooter = () => {
      document.querySelectorAll('details.footer-fold').forEach(node => {
        (node as HTMLDetailsElement).open = media.matches;
      });
    };
    syncFooter();
    media.addEventListener('change', syncFooter);
    return () => media.removeEventListener('change', syncFooter);
  }, []);
  useEffect(() => {
    const placeIndicator = () => {
      const portal = document.querySelector('nextjs-portal');
      const toast = portal?.shadowRoot?.querySelector('.nextjs-toast');
      if (!(toast instanceof HTMLElement)) return;
      const mobile = window.matchMedia('(max-width: 767px)').matches;
      toast.style.left = mobile ? 'auto' : '';
      toast.style.right = mobile ? '10px' : '';
      toast.style.bottom = mobile ? 'calc(var(--mobile-bar-h, 66px) + 16px)' : '';
      toast.style.transform = mobile ? 'scale(0.82)' : '';
      toast.style.transformOrigin = mobile ? 'bottom right' : '';
      toast.style.visibility = mobile ? 'hidden' : '';
    };
    placeIndicator();
    const observer = new MutationObserver(placeIndicator);
    observer.observe(document.body, { childList: true });
    const timer = window.setInterval(placeIndicator, 300);
    window.addEventListener('resize', placeIndicator);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      window.removeEventListener('resize', placeIndicator);
    };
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
  const campaign = bare === '/market-report' || bare.startsWith('/market-report/') || bare === '/insiders/hand-raise' || bare.startsWith('/insiders/hand-raise/');
  const bar = contextBar(path);
  const current = (href: string) => {
    const target = href.length > 1 ? href.replace(/\/$/, '') : href;
    return target === '/' ? bare === '/' : bare === target || bare.startsWith(target + '/');
  };

  return (
    <div className={campaign ? 'prime-app-shell campaign-page' : 'prime-app-shell'}>
      <a className="prime-skip-link" href="#main">Skip to content</a>
      <div className="site-chrome">
      <nav className="prime-nav" aria-label="Main navigation">
        <Link href="/" aria-label="PRIME Real Estate home"><img src="/shared/assets/prime-logo-navy.png" alt="PRIME Real Estate" /></Link>
        <div id="primary-navigation-links" className={open ? 'nav-links open' : 'nav-links'}>
          <div className="nav-menu-scroll">
            {LINKS.map(([href, label]) => (
              <Link className="nav-desktop-link" key={href} href={href} aria-current={current(href) ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>
            ))}
            <p className="nav-menu-label">Browse</p>
            {MENU_BROWSE.map(([href, label]) => (
              <Link className="nav-menu-link" key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
            ))}
            <p className="nav-menu-label">Popular areas</p>
            {MENU_AREAS.map(([href, label]) => (
              <Link className="nav-menu-link" key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
            ))}
            <p className="nav-menu-label">Property types</p>
            {MENU_TYPES.map(([href, label]) => (
              <Link className="nav-menu-link" key={href + label} href={href} onClick={() => setOpen(false)}>{label}</Link>
            ))}
            <p className="nav-menu-label">PRIME</p>
            {MENU_PRIME.map(([href, label]) => (
              <Link className="nav-menu-link" key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
            ))}
            <Link className="nav-menu-account" href={accountLabel === 'My account' ? '/account' : '/account/?mode=signin'} onClick={() => setOpen(false)}>{accountLabel === 'My account' ? 'My account' : 'Log in / Create account'}</Link>
          </div>
          <div className="nav-menu-actions">
            <Link className="btn btn--primary nav-menu-cta" href="/home-valuation/" onClick={() => setOpen(false)}>Book a Home Valuation</Link>
            <a className="btn btn--secondary" href={'tel:' + WEBSITE_PHONE_TEL}>Call {WEBSITE_PHONE_DISPLAY}</a>
            <a className="btn btn--secondary" href="mailto:info@primebrokerage.ca">Email</a>
          </div>
        </div>
        <Link className="nav-account" href={accountLabel === 'My account' ? '/account' : '/account/?mode=signin'}>
          <span className="nav-account-full">{accountLabel === 'My account' ? 'My account' : 'Sign in'}</span>
          <span className="nav-account-short">{accountLabel === 'My account' ? 'My account' : 'Sign in'}</span>
        </Link>
        <button type="button" className="menu-toggle" aria-expanded={open} aria-controls="primary-navigation-links" aria-label={open ? 'Close' : 'Menu'} onClick={() => setOpen(value => !value)}>
          {open ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 8h14M5 16h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          )}
        </button>
      </nav>
      </div>
      <ConsentBanner />
      <span id="main" tabIndex={-1} />
      {children}
      <footer className="site-footer">
        {campaign ? null : <FooterInsidersSignup />}
        <div className="footer-grid">
          <div>
            <img className="footer-logo" src="/shared/assets/prime-logo-navy.png" alt="PRIME Real Estate Brokerage" />
            <p className="footer-blurb"><span className="footer-blurb-lead">More than a brokerage, a real estate platform.<br /></span>PRIME Real Estate Brokerage<br />302-200 Villagewalk Boulevard, London, ON N5X 0A6</p>
          </div>
          {FOOTER.map(([heading, links]) => (
            <details className="footer-fold footer-col" key={String(heading)}>
              <summary className="footer-heading">{heading}</summary>
              <div className="footer-links">
                {(links as [string, string][]).map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
              </div>
            </details>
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
          <span className="footer-social">
            <a href="https://www.instagram.com/primebrokerage.ca/" target="_blank" rel="noopener noreferrer">Instagram</a>
            <a href="https://www.youtube.com/@PrimeRealEstate" target="_blank" rel="noopener noreferrer">YouTube</a>
          </span>
          <span>© {year} PRIME Real Estate Brokerage</span>
        </div>
      </footer>
      {campaign ? null : <nav className={bare.startsWith('/home-valuation') ? 'context-bar is-compact' : 'context-bar'} aria-label="Page actions">
        {bare.startsWith('/home-valuation') ? null : <Link href={bar.href} aria-label={bar.label}><BarIcon name={bar.label === 'Ask PRIME to watch' ? 'bell' : 'spark'} /><span>{shortBarLabel(bar.label)}</span></Link>}
        <a href={'tel:' + WEBSITE_PHONE_TEL} aria-label="Call"><BarIcon name="phone" /><span>Call</span></a>
        <a href="mailto:info@primebrokerage.ca" aria-label="Email"><BarIcon name="mail" /><span>Email</span></a>
      </nav>}
      {campaign ? null : <nav className="proto-mobile-bar" aria-label="Mobile">
        {MOBILE.map(([href, label, icon]) => (
          <Link key={label} href={href}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1B2562" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
            {label}
          </Link>
        ))}
      </nav>}
    </div>
  );
}
