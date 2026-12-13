import Link from 'next/link';
import type { ReactNode } from 'react';
import { SaveSearch } from './SaveSearch';
import { SpecialistInquiry } from './SpecialistInquiry';
import { ActiveClassList } from './ActiveClassList';
import { SalesRequest } from './SalesRequest';
import { LegalFinePrint } from './LegalFinePrint';
import { MobileActionBar } from './MobileActionBar';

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
}) {
  const showStats = Boolean(stats && stats.available && !stats.capped && stats.count != null && stats.count > 0);
  const valueHref = worthHref || '/home-valuation/?type=' + encodeURIComponent(assetClass) + '&area=' + encodeURIComponent(area);
  return (
    <>
      <section className="hc-hero platform-hero pilot-hero">
        <img className="hc-hero-photo" src={image} alt={imageAlt} />
        <div className="hc-hero-grad" />
        <div className="hc-hero-content">
          <div className="hc-kicker">{eyebrow}</div>
          <h1>{title}</h1>
          <p className="hc-lede">{lede}</p>
          <div className="platform-cta">
            {cta ? <a className="button" href={cta.href}>{cta.label}</a> : null}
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
        {copyApproved && guide ? <p className="area-copy">{guide}</p> : null}
        {typeLinks.length ? (
          <nav className="area-types" aria-label="Property types">
            <h2>Browse by property type</h2>
            <ul>
              {typeLinks.map(link => <li key={link.href}><Link href={link.href}>{link.label}</Link></li>)}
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
        <LegalFinePrint />
      </section>
      <MobileActionBar valueHref={valueHref} />
    </>
  );
}
