import { createElement } from 'react';

export function listingCountPlan({ countArea = false, statsCount = false } = {}) {
  if (countArea) return ['server'];
  if (statsCount) return ['stats'];
  return [];
}

export function listingCountCopy(count, label) {
  if (count === 1) return String(label).replace(/\bactive listings\b/g, 'active listing');
  return label;
}

export function AreaCountLine({ count, label }) {
  if (!Number.isSafeInteger(count) || count < 1) return null;
  return createElement(
    'p',
    { className: 'pilot-stat', 'data-listing-count': 'true' },
    createElement('strong', null, count.toLocaleString('en-CA')),
    ' ' + listingCountCopy(count, label),
  );
}
