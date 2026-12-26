'use client';

import { useEffect, useState } from 'react';

const TABS = [
  ['overview', 'Overview'],
  ['property-details', 'Property Details'],
  ['rooms', 'Rooms'],
  ['map-neighbourhood', 'Map & Neighbourhood'],
  ['mortgage', 'Mortgage'],
  ['similar-homes', 'Similar Homes'],
] as const;

export function ListingJumpTabs({ sold = false }: { sold?: boolean }) {
  const tabs = sold ? TABS.filter(([id]) => id !== 'mortgage') : TABS;
  const [active, setActive] = useState<string>(tabs[0][0]);
  useEffect(() => {
    const nodes = tabs.map(([id]) => document.getElementById(id)).filter((node): node is HTMLElement => Boolean(node));
    if (!nodes.length) return undefined;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible?.target?.id) setActive(visible.target.id);
    }, { rootMargin: '-30% 0px -55% 0px', threshold: [0.15, 0.4] });
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [sold]);
  return (
    <nav className="listing-jump-tabs" aria-label="Listing sections" data-jump-tabs="true">
      {tabs.map(([id, label]) => (
        <a
          key={id}
          href={'#' + id}
          className={active === id ? 'is-active' : undefined}
          aria-current={active === id ? 'true' : undefined}
          onClick={() => {
            const node = document.getElementById(id);
            const panel = node instanceof HTMLDetailsElement ? node : node?.closest('details');
            if (panel) panel.open = true;
          }}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
