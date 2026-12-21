export function listingMoney(value: number | null) {
  if (value == null) return 'Price on request';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

type ListingFactFields = {
  id?: string;
  listingId?: string | null;
  address: string | null;
  listPrice: number | null;
  listOfficeName: string;
  city: string | null;
  beds: number | null;
  baths: number | null;
  propertyType: string | null;
  propertySubType?: string | null;
  transactionType?: string | null;
  listAgentName: string | null;
  status?: string | null;
};

function mlsLabel(listing: ListingFactFields) {
  return listing.listingId || listing.id || '';
}

function quickSpecs(listing: ListingFactFields) {
  const lease = listing.transactionType === 'For Lease' || listing.transactionType === 'For Sale or Lease';
  const mls = mlsLabel(listing);
  return [
    listing.beds == null ? null : listing.beds + ' bd',
    listing.baths == null ? null : listing.baths + ' ba',
    listing.propertyType,
    mls ? 'MLS# ' + mls : null,
    lease ? 'For Lease' : null,
  ].filter(Boolean).join(' · ');
}

export function ListingFacts({
  listing,
  part = 'all',
}: {
  listing: ListingFactFields;
  part?: 'all' | 'header' | 'details';
}) {
  const lease = listing.transactionType === 'For Lease' || listing.transactionType === 'For Sale or Lease';
  const header = (
    <>
      <div className="eyebrow">{lease ? 'Active lease listing' : 'Active listing'}</div>
      <h1>{listing.address || 'Address withheld by the seller'}</h1>
      <p className="sold-price">{listingMoney(listing.listPrice)}{lease && listing.listPrice != null ? '/mo' : ''}</p>
      <p className="listing-quick-specs">{quickSpecs(listing)}</p>
    </>
  );
  const details = (
    <>
      <h2>Property facts</h2>
      <p>{[listing.city, listing.propertySubType, listing.status || 'Active', listing.listAgentName].filter(Boolean).join(' · ')}</p>
      <p>Listing brokerage: {listing.listOfficeName}</p>
    </>
  );
  return (
    <article data-listing-card="true" className={part === 'details' ? 'listing-details' : 'listing-facts'}>
      {part !== 'details' ? header : null}
      {part !== 'header' ? details : null}
    </article>
  );
}
