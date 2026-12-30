import Link from 'next/link';

type Card = {
  id: string;
  address: string | null;
  city: string | null;
  listPrice: number | null;
  listOfficeName: string;
};

function money(value: number | null) {
  if (value == null) return 'Price on request';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

export function ActiveClassList({ listings, heading, selection = false }: { listings: Card[]; heading: string; selection?: boolean }) {
  if (!listings.length) return null;
  return (
    <section className="pilot-listings-wrap">
      <h2>{heading}</h2>
      {selection ? <p className="pilot-note">A selection of current listings.</p> : null}
      <div className="pilot-listings">
        {listings.map(listing => (
          <article key={listing.id} className="pilot-listing" data-listing-card="true">
            <p className="sold-price">{money(listing.listPrice)}</p>
            <p><Link href={'/listings/' + listing.id + '/'}>{listing.address || 'Address on request'}</Link></p>
            <p>{listing.city}</p>
            <p>Listing brokerage: {listing.listOfficeName}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
