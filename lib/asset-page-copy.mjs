const LABELS = {
  residential: 'Homes',
  commercial: 'Commercial',
  'vacant-land': 'Land',
  waterfront: 'Waterfront',
  farms_land: 'Farms',
};

function fit(value, max) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  return text.slice(0, max - 1).trim() + '.';
}

export function assetPageCopy(page) {
  const name = page.communityName || 'This area';
  const label = LABELS[page.assetClass] || 'Property';
  const place = page.containedIn || 'Ontario';
  let title = name + ' ' + label + ' | PRIME Real Estate';
  if (title.length > 60) title = name + ' ' + label + ' | PRIME';
  if (title.length > 60) title = fit(name + ' | PRIME', 60);
  let description = name + ' ' + label.toLowerCase() + ' for sale. ' + name + ' is in ' + place + '. Ask the PRIME team what is active, or what a property there could be worth.';
  if (description.length < 130) description += ' A local specialist follows up.';
  if (description.length < 130) description += ' No obligation.';
  description = fit(description, 155);
  if (description.length < 130) description = (description + ' Ask PRIME for the current listings.').slice(0, 155);
  const intro = page.containedIn
    ? name + ' is in ' + page.containedIn + ', Ontario.'
    : name + ' is in Ontario.';
  return { title, description, intro };
}
