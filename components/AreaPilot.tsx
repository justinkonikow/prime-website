import Link from 'next/link';
import { SaveSearch } from './SaveSearch';
import { SpecialistInquiry } from './SpecialistInquiry';
import { ActiveClassList } from './ActiveClassList';
import { VOW_BONA_FIDE_NOTICE, VOW_COPYRIGHT_NOTICE, VOW_NOT_FULL_ACCESS_NOTICE, VOW_RELIABLE_NOTICE } from '../lib/vow-policy.mjs';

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

export function AreaPilot({
  image,
  imageAlt,
  eyebrow,
  title,
  lede,
  hook,
  cta,
  guide,
  specialist,
  stats,
  listings,
  sourcePage,
  assetClass,
  area,
  criteria,
  alertHeading,
  inquiryHeading,
  listingsHeading = 'Active listings',
  selection = false,
}: {
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  lede: string;
  hook?: string;
  cta?: { href: string; label: string };
  guide: string;
  specialist: { label: string; email: string; contact: string };
  stats: Stats;
  listings: Card[];
  sourcePage: string;
  assetClass: string;
  area: string;
  criteria: string;
  alertHeading: string;
  inquiryHeading: string;
  listingsHeading?: string;
  selection?: boolean;
}) {
  const showStats = Boolean(stats && stats.available && !stats.capped && stats.count != null && stats.count > 0);
  return (
    <>
      <section className="hc-hero platform-hero pilot-hero">
        <img className="hc-hero-photo" src={image} alt={imageAlt} />
        <div className="hc-hero-grad" />
        <div className="hc-hero-content">
          <div className="hc-kicker">{eyebrow}</div>
          <h1>{title}</h1>
          <p className="hc-lede">{lede}</p>
          {cta ? (
            <div className="platform-cta">
              <a className="button" href={cta.href}>{cta.label}</a>
            </div>
          ) : null}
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
            <SpecialistInquiry sourcePage={sourcePage} assetClass={assetClass} area={area} heading={inquiryHeading} />
            <p className="pilot-contact"><a href={'mailto:' + specialist.email}>{specialist.email}</a> · <Link href="/our-team/">Meet the team</Link></p>
          </div>
        </div>
        <p className="copy-placeholder" data-copy-review="justin"><strong>Draft for Justin&apos;s review.</strong> {guide}</p>
        {showStats && stats && stats.count != null ? (
          <p className="pilot-stat"><strong>{stats.count.toLocaleString('en-CA')}</strong> {stats.label}</p>
        ) : null}
        <ActiveClassList listings={listings} heading={listingsHeading} selection={selection} />
        <div className="pilot-notices">
          <p className="notice">{VOW_RELIABLE_NOTICE}</p>
          <p className="notice">{VOW_BONA_FIDE_NOTICE}</p>
          <p className="notice">{VOW_NOT_FULL_ACCESS_NOTICE}</p>
          <p className="notice">{VOW_COPYRIGHT_NOTICE}</p>
        </div>
      </section>
    </>
  );
}
