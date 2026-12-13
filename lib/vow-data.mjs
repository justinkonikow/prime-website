// Deterministic mapping only. Never replace a missing sold value with asking
// price, and never pass this output to an AI/LLM service.
export function reportedNumber(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  // OData numeric text must be decimal; Number() also accepts hex/binary.
  if (typeof value === 'string' && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}
const money = value => {
  const number = reportedNumber(value);
  return number !== null && number > 0 ? number : null;
};
const text = value => typeof value === 'string' ? value.trim() : '';
export function reportedDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value)) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  const calendar = new Date(Date.UTC(year, month - 1, day));
  return calendar.getUTCFullYear() === year && calendar.getUTCMonth() === month - 1 && calendar.getUTCDate() === day ? value.slice(0, 10) : null;
}
export function mapSoldRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record) ||
      text(record.MlsStatus).toLowerCase() !== 'sold' || !text(record.ListingKey)) return null;
  // Seller opt-outs travel in the feed too. A missing/unknown permission is
  // not consent. Never return even partial details of a withheld listing.
  if (record.InternetEntireListingDisplayYN !== true) return null;
  const listingDate = reportedDate(record.ListingContractDate);
  if (!listingDate || listingDate < '2003-01-01') return null;
  // Do not publish a listing without its required listing-brokerage attribution.
  if (!text(record.ListOfficeName)) return null;
  const soldPrice = money(record.ClosePrice);
  const listPrice = money(record.ListPrice);
  return {
    id: text(record.ListingKey), address: record.InternetAddressDisplayYN === true ? text(record.UnparsedAddress) || null : null,
    city: text(record.City) || null, soldPrice, listPrice,
    propertyType: text(record.PropertyType) || null,
    listOfficeName: text(record.ListOfficeName) || null,
    listAgentName: text(record.ListAgentFullName) || null,
    soldDate: reportedDate(record.CloseDate), daysOnMarket: reportedNumber(record.DaysOnMarket),
    beds: reportedNumber(record.BedroomsTotal), baths: reportedNumber(record.BathroomsTotalInteger),
    soldToListPercent: soldPrice !== null && listPrice !== null ? Math.round(soldPrice / listPrice * 1000) / 10 : null,
  };
}
