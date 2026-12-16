import { pageByPath } from './seo-catalog.mjs';

export function humanPathLabel(href) {
  const page = pageByPath(href);
  if (page && page.h1 && !String(page.h1).includes('/') && String(page.h1).length < 90) return page.h1;
  return String(href || '').split('/').filter(Boolean).map(part => part.split('-').filter(Boolean).map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')).join(' ');
}
