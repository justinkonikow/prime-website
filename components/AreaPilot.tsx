import Link from 'next/link';
import type { ReactNode } from 'react';
import { SaveSearch } from './SaveSearch';
import { SpecialistInquiry } from './SpecialistInquiry';
import { ActiveClassList } from './ActiveClassList';
import { SalesRequest } from './SalesRequest';
import { LegalFinePrint } from './LegalFinePrint';
import { MobileActionBar } from './MobileActionBar';
import { TeamStrip } from './TeamStrip';
import { ReviewsBlock } from './ReviewsBlock';
import { JsonLd } from './JsonLd';
import { breadcrumbJsonLd } from '../lib/structured-data.mjs';

type Card = {
  id: string;
  address: string | null;
  city: string | null;
  listPrice: number | null;
  listOfficeName: string;
};

type Stats = {
  available: boolean;
  count: number | null;
  capped: boolean;
  label: string;
} | null;

type TypeLink = { href: string; label: string };

function valuationTypeParam(assetClass: string) {
  if (assetClass === 'farms_land') return 'farm';
  return assetClass;
}

function TypeIcon({ label }: { label: string }) {
  const text = label.toLowerCase();
  const kind = text.includes('water') || text.includes('shore') ? 'wave'
    : text.includes('farm') || text.includes('land') || text.includes('acre') ? 'field'
    : text.includes('commercial') ? 'building'
    : text.includes('home') || text.includes('residential') ? 'house' : 'pin';
  if (kind === 'house') {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3 3 11h2v9h6v-6h2v6h6v-9h2L12 3z" /></svg>;
  }
  if (kind === 'wave') {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 15c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2v2c-2 0-2 2-4 2s-2-2-4-2-2 2-4 2-2-2-4-2-2 2-4 2v-2zm0-6c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2v2c-2 0-2 2-4 2s-2-2-4-2-2 2-4 2-2-2-4-2-2 2-4 2V9z" /></svg>;
  }
  if (kind === 'field') {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 18h16v2H4v-2zm2-3 6-10 6 10H6z" /></svg>;
  }
  if (kind === 'building') {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 20V6h8v14H4zm2-2h4V8H6v10zm8 2V3h8v17h-8zm2-2h4V5h-4v13z" /></svg>;
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" /></svg>;
}

export function AreaPilot({
  image,
  imageAlt,
  eyebrow,
  title,
  lede,
  hook,
  cta,
  worthHref,
  guide,
  copyApproved = false,
  specialist,
  stats,
  listings,
  listingsSlot = null,
  emptyNote = '',
  sourcePage,
  assetClass,
  area,
  criteria,
  alertHeading,
  inquiryHeading,
  listingsHeading = 'Active listings',
  selection = false,
  salesArea = '',
  typeLinks = [],
  teamSlugs,
  breadcrumb = true,
}: {
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  lede: string;
  hook?: string;
  cta?: { href: string; label: string };
  worthHref?: string;
  guide: string;
  copyApproved?: boolean;
  specialist: { label: string; email: string; contact: string };
  stats: Stats;
  listings: Card[];
  listingsSlot?: ReactNode;
  emptyNote?: string;
  sourcePage: string;
  assetClass: string;
  area: string;
  criteria: string;
  alertHeading: string;
  inquiryHeading: string;
  listingsHeading?: string;
  selection?: boolean;
  salesArea?: string;
  typeLinks?: TypeLink[];
  teamSlugs?: string[];
  breadcrumb?: boolean;
}) {
  const showStats = Boolean(stats && stats.available && !stats.capped && stats.count != null && stats.count > 0);
  const valueHref = worthHref || '/home-valuation/?type=' + encodeURIComponent(valuationTypeParam(assetClass)) + '&area=' + encodeURIComponent(area);
  return (
    <>
      {breadcrumb ? <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: area || title, path: sourcePage }], sourcePage)} /> : null}
      <section className="hc-hero platform-hero pilot-hero">
        <img className="hc-hero-photo" src={image} alt={imageAlt} />
        <div className="hc-hero-grad" />
        <div className="hc-hero-content">
          <div className="hc-kicker">{eyebrow}</div>
          <h1>{title}</h1>
          <p className="hc-lede">{lede}</p>
          <div className="platform-cta">
            {cta ? <a className="button" href={cta.href}>{cta.label}</a> : null}
            <a className="button secondary" href="tel:+15194739992">Call 519 473 9992</a>
            <a className="button secondary" href={valueHref}>What&apos;s my property worth?</a>
          </div>
          {hook ? <p className="hero-proof">{hook}</p> : null}
        </div>
      </section>
      <section className="page pilot-body">
        <div className="pilot-columns" id="area-alert">
          <div className="pilot-panel">
            <SaveSearch
              inline
              heading={alertHeading}
              sourcePage={sourcePage}
              assetClass={assetClass}
              area={area}
              criteria={criteria}
              buttonLabel={alertHeading}
            />
          </div>
          <div className="pilot-panel">
            <SpecialistInquiry sourcePage={sourcePage} assetClass={assetClass} area={area} heading={inquiryHeading} showAgreement />
            <p className="pilot-contact"><a href={'mailto:' + specialist.email}>{specialist.email}</a> · <Link href="/our-team/">Meet the team</Link></p>
          </div>
        </div>
        {copyApproved && guide ? (
          <div className="area-copy">
            {guide.split(/\n\n+/).map(paragraph => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)}
          </div>
        ) : null}
        <ReviewsBlock />
        {typeLinks.length ? (
          <nav className="area-types" aria-label="Property types">
            <h2>Browse by property type</h2>
            <ul className="type-chips">
              {typeLinks.map(link => (
                <li key={link.href}>
                  <Link className="type-chip" href={link.href}><TypeIcon label={link.label} />{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        {salesArea ? <SalesRequest area={salesArea} sourcePage={sourcePage} /> : null}
        {showStats && stats && stats.count != null ? (
          <p className="pilot-stat"><strong>{stats.count.toLocaleString('en-CA')}</strong> {stats.label}</p>
        ) : null}
        <ActiveClassList listings={listings} heading={listingsHeading} selection={selection} />
        {listingsSlot}
        {!listings.length && !listingsSlot && emptyNote ? <p className="pilot-empty">{emptyNote}</p> : null}
        <TeamStrip slugs={teamSlugs} />
        <LegalFinePrint />
      </section>
      <MobileActionBar valueHref={valueHref} />
    </>
  );
}
