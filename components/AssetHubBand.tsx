import Link from 'next/link';
import { ActiveClassList } from './ActiveClassList';

type Card = {
  id: string;
  address: string | null;
  city: string | null;
  listPrice: number | null;
  listOfficeName: string;
};

export function AssetHubBand({
  whyTitle,
  why,
  specialistHref,
  specialistName,
  specialistRole,
  specialistPhoto,
  specialistBenefit,
  listings,
  listingHeading,
  listingId,
}: {
  whyTitle: string;
  why: { title: string; body: string }[];
  specialistHref: string;
  specialistName: string;
  specialistRole: string;
  specialistPhoto: string;
  specialistBenefit: string;
  listings: Card[];
  listingHeading: string;
  listingId?: string;
}) {
  return (
    <>
      <section className="asset-why" aria-labelledby="asset-why-heading">
        <h2 id="asset-why-heading">{whyTitle}</h2>
        <div className="asset-why-grid">
          {why.map(item => (
            <article key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>
      <div id={listingId}>
        <ActiveClassList listings={listings} heading={listingHeading} />
        {!listings.length ? <p className="pilot-note">Ask a specialist for the current {listingHeading.toLowerCase()}.</p> : null}
      </div>
      <article className="asset-specialist">
        <img src={specialistPhoto} alt={specialistName} />
        <div>
          <p className="eyebrow">Specialist desk</p>
          <h2>{specialistName}</h2>
          <p>{specialistRole}</p>
          <p>{specialistBenefit}</p>
          <p><Link className="button" href={specialistHref}>Open the specialist profile</Link></p>
        </div>
      </article>
    </>
  );
}
