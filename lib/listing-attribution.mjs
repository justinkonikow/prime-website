export function listingMlsNumber(listing) {
  const listingId = typeof listing?.listingId === 'string' ? listing.listingId.trim() : '';
  if (listingId) return listingId;
  const id = typeof listing?.id === 'string' ? listing.id.trim() : '';
  return id;
}

export function listingCardAttribution(listing) {
  const brokerage = typeof listing?.listOfficeName === 'string' ? listing.listOfficeName.trim() : '';
  const mls = listingMlsNumber(listing);
  if (mls && brokerage) return mls + ', ' + brokerage;
  return brokerage || mls;
}
