const BRAND = ' | PRIME Real Estate';

export function brandedTitle(subject) {
  return String(subject || '').replace(/\s+/g, ' ').trim() + BRAND;
}

export const TITLES = {
  byron: brandedTitle('Byron Homes for Sale'),
  exeter: brandedTitle('Exeter Homes for Sale'),
  huronFarms: brandedTitle('Huron County Farms for Sale'),
  lakeHuron: 'Lake Huron Waterfront: Grand Bend to Bayfield | PRIME Real Estate',
  farms: brandedTitle('Farms and Land for Sale'),
  commercial: brandedTitle('Commercial Real Estate'),
  waterfront: brandedTitle('Lake Huron Waterfront Homes'),
  sellers: brandedTitle('Sell Your Property'),
  newDevelopment: brandedTitle('New Homes for Sale'),
  grandBend: brandedTitle('Grand Bend Homes and Cottages'),
  bayfield: brandedTitle('Bayfield Homes for Sale'),
  southHuronFarms: brandedTitle('Exeter and South Huron Farms'),
  londonCommercial: brandedTitle('London Commercial Real Estate'),
  goderich: brandedTitle('Goderich Waterfront Homes'),
  valuation: brandedTitle("What's Your Property Worth"),
  recreational: brandedTitle('Recreational Property'),
};
