import Link from 'next/link';
import { SaveSearch } from './SaveSearch';
import { SpecialistInquiry } from './SpecialistInquiry';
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
  guide,
  specialist,
  stats,
  listings,
  sourcePage,
  assetClass,
  area,
  criteria,
}: {
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  lede: string;
  hook: string;
  guide: string;
  specialist: { name: string; email: string; slug: string; placeholder: boolean };
  stats: Stats;
  listings: Card[];
  sourcePage: string;
  assetClass: string;
  area: string;
  criteria: string;
}) {
  return (
    <>
      <section className="hc-hero platform-hero pilot-hero">
        <img className="hc-hero-photo" src={image} alt={imageAlt} />
        <div className="hc-hero-grad" />
        <div className="hc-hero-content">
          <div className="hc-kicker">{eyebrow}</div>
          <h1>{title}</h1>
          <p className="hc-lede">{lede}</p>
          <p className="hero-proof">{hook}</p>
        </div>
      </section>
      <section className="page pilot-body">
        <aside className="stat-box" aria-label="Active listing count">
          <h2>Active listings</h2>
          {stats && stats.available && stats.count != null ? (
            <p><strong>{stats.count.toLocaleString('en-CA')}</strong> {stats.label}{stats.capped ? ' Each search returns at most 100 rows.' : ''}</p>
          ) : (
            <p>This count is not available.</p>
          )}
          <p>Active listings only. This is not a sold figure and not full MLS® access.</p>
        </aside>
        <aside className="notice" data-copy-review="justin">
          <p><strong>Draft for Justin&apos;s review.</strong> {guide}</p>
        </aside>
        <section className="specialist-card">
          <div className="eyebrow">Specialist</div>
          <h2>{specialist.name}</h2>
          {specialist.placeholder ? <p>Owner not assigned yet. {specialist.name} is the backup until Justin names one.</p> : null}
          <p><a href={'mailto:' + specialist.email}>{specialist.email}</a></p>
          <p><Link href={'/agents/' + specialist.slug + '/'}>View profile</Link></p>
        </section>
        <SaveSearch sourcePage={sourcePage} assetClass={assetClass} area={area} criteria={criteria} buttonLabel="Save this search" />
        <SpecialistInquiry sourcePage={sourcePage} assetClass={assetClass} area={area} heading="Ask the specialist" />
        <section>
          <h2>Active listings for this page</h2>
          {listings.length ? listings.map(listing => (
            <article key={listing.id} className="sold-card">
              <div>
                <p className="sold-price">{listing.listPrice == null ? 'Price not reported' : new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(listing.listPrice)}</p>
                <p><Link href={'/listings/' + listing.id + '/'}>{listing.address || 'Address withheld by the seller'}</Link></p>
                <p>Listing brokerage: {listing.listOfficeName}</p>
                <p>{listing.city}</p>
              </div>
            </article>
          )) : <p>No displayable active listings of this type were returned. The filters were not widened.</p>}
        </section>
        <p className="notice">{VOW_RELIABLE_NOTICE}</p>
        <p className="notice">{VOW_BONA_FIDE_NOTICE}</p>
        <p className="notice">{VOW_NOT_FULL_ACCESS_NOTICE}</p>
        <p className="notice">{VOW_COPYRIGHT_NOTICE}</p>
      </section>
    </>
  );
}
