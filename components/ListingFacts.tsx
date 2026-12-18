export function listingMoney(value: number | null) {
  if (value == null) return 'Price on request';
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(value);
}

export function ListingFacts({
  listing,
}: {
  listing: {
    address: string | null;
    listPrice: number | null;
    listOfficeName: string;
    city: string | null;
    beds: number | null;
    baths: number | null;
    propertyType: string | null;
    transactionType?: string | null;
    listAgentName: string | null;
  };
}) {
  const lease = listing.transactionType === 'For Lease' || listing.transactionType === 'For Sale or Lease';
  return (
    <article data-listing-card="true">
      <div className="eyebrow">{lease ? 'Active lease listing' : 'Active listing'}</div>
      <h1>{listing.address || 'Address withheld by the seller'}</h1>
      <p className="sold-price">{listingMoney(listing.listPrice)}{lease && listing.listPrice != null ? '/mo' : ''}</p>
      <p>Listing brokerage: {listing.listOfficeName}</p>
      <p>{[listing.city, listing.beds == null ? null : listing.beds + ' bd', listing.baths == null ? null : listing.baths + ' ba', listing.propertyType, lease ? 'For Lease' : null, listing.listAgentName].filter(Boolean).join(' · ')}</p>
    </article>
  );
}
