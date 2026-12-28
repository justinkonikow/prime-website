import Link from 'next/link';
import type { ReactNode } from 'react';
import { SpecialistInquiry } from './SpecialistInquiry';
import { AreaBoard } from './AreaBoard';
import { SoldNearby } from './SoldNearby';
import { MobileActionBar } from './MobileActionBar';
import { listingCountPlan } from '../lib/area-count-line.mjs';
import { listingTypeFor } from '../lib/listing-type.mjs';
import { AreaFaq } from './AreaFaq';
import { areaIntro } from '../lib/area-faqs.mjs';
import { ReviewsBlock } from './ReviewsBlock';
import { quotesFor } from '../lib/review-quotes.mjs';
import { JsonLd } from './JsonLd';
import { breadcrumbJsonLd } from '../lib/structured-data.mjs';
import { PhotoCredit } from './PhotoCredit';
import { AreaTourBlock } from './AreaTourBlock';
import { submarketByPath } from '../lib/submarkets.mjs';
import { EditorialGuide } from './EditorialGuide';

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
  intro = '',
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
  soldCity = '',
  typeLinks = [],
  breadcrumb = true,
  countArea = '',
  faqs = [],
  boardCity = '',
  boardCommunity = '',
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
  intro?: string;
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
  soldCity?: string;
  typeLinks?: TypeLink[];
  breadcrumb?: boolean;
  countArea?: string;
  faqs?: { q: string; a: string }[];
  boardCity?: string;
  boardCommunity?: string;
}) {
  const showStats = Boolean(stats && stats.available && !stats.capped && stats.count != null && stats.count > 0);
  const countPlan = listingCountPlan({ countArea: Boolean(countArea), statsCount: showStats });
  const soldNoun = assetClass === 'commercial' || assetClass === 'farms_land' ? 'properties' : 'homes';
  const valueHref = worthHref || '/home-valuation/?type=' + encodeURIComponent(valuationTypeParam(assetClass)) + '&area=' + encodeURIComponent(area);
  const boardType = listingTypeFor(sourcePage, assetClass);
  return (
    <>
      {breadcrumb ? <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: area || title, path: sourcePage }], sourcePage)} /> : null}
      <section className="area-poi-hero" data-poi-hero="true">
        <img src={image} alt={imageAlt} />
        <div className="area-poi-hero-copy">
          <p className="hc-kicker">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="hc-lede">{lede}</p>
        </div>
      </section>
      <section className="area-fold">
        {countPlan.includes('stats') && stats && stats.count != null ? (
          <p className="pilot-stat" data-listing-count="true"><strong>{stats.count.toLocaleString('en-CA')}</strong> {stats.label}</p>
        ) : null}
        <AreaBoard board={{ area: countArea, city: boardCity || area, community: boardCommunity, type: boardType }} countLabel={countArea ? 'active listings in ' + area + '.' : ''} />
      </section>
      <EditorialGuide
        place={area || title}
        lifestyle={intro || areaIntro(area) || ('Local notes for ' + (area || title) + ' cover the streets, parks, and everyday services buyers and sellers actually use.')}
        schools={'Confirm current school boundaries for ' + (area || title) + ' with the local school board before you buy. A nearby school on a map is a starting point, not an assignment.'}
        commute={'Ask a specialist how ' + (area || title) + ' fits the trips your household makes for work, school, and daily errands.'}
      />
      <section className="area-actions" data-cta-group="hero">
        <a data-cta="primary" data-hero-primary="" className="button" href={valueHref}>What&apos;s my home worth?</a>
        <a data-cta="secondary" className="button secondary" href="#area-alert">Ask PRIME to watch this area</a>
      </section>
      <section className="page" id="area-alert">
        <SpecialistInquiry sourcePage={sourcePage} assetClass={assetClass} area={area} heading={alertHeading || 'Ask PRIME to watch this area'} showAgreement watchOffer watchLabel={alertHeading || 'Ask PRIME to watch this'} criteria={criteria} submitLabel={assetClass === 'commercial' ? 'Send to a commercial specialist' : submarketByPath(sourcePage) ? 'Connect with a local specialist' : undefined} />
        <p className="pilot-contact"><a href={'mailto:' + specialist.email}>{specialist.email}</a></p>
      </section>
      <section className="area-about" data-area-about="true">
        <h2>About {area}</h2>
        <div className="area-about-fold">
          <img src={image} alt={imageAlt} />
          <PhotoCredit src={image} />
          <p className="area-intro">{intro || areaIntro(area)}</p>
          {copyApproved && guide ? (
            <div className="area-copy">
              {guide.split(/\n\n+/).map(paragraph => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)}
            </div>
          ) : null}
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
        </div>
        {faqs.length ? <AreaFaq items={faqs} /> : null}
      </section>
      <AreaTourBlock path={sourcePage} />
      <SoldNearby city={soldCity || area} area={area} noun={soldNoun} />
      <ReviewsBlock quotes={assetClass === 'commercial' ? quotesFor('commercial') : []} />
      <MobileActionBar alertsHref="#area-alert" primaryLabel="Watch this area" />
    </>
  );
}
