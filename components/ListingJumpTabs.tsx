'use client';

import { useEffect, useState } from 'react';

function revealJumpTab(link: HTMLElement) {
  const nav = link.closest('.listing-jump-tabs');
  if (!(nav instanceof HTMLElement)) return;
  const navBox = nav.getBoundingClientRect();
  const linkBox = link.getBoundingClientRect();
  const pad = 12;
  if (linkBox.left < navBox.left + pad) nav.scrollLeft -= navBox.left + pad - linkBox.left;
  else if (linkBox.right > navBox.right - pad) nav.scrollLeft += linkBox.right - (navBox.right - pad);
}

const TABS = [
  ['overview', 'Overview'],
  ['property-details', 'Details'],
  ['rooms', 'Rooms'],
  ['history', 'History'],
  ['schools', 'Schools'],
  ['mortgage', 'Mortgage'],
  ['comparables', 'Comparables'],
  ['map-neighbourhood', 'Map'],
] as const;

export function ListingJumpTabs({ sold = false }: { sold?: boolean }) {
  const tabs = sold ? TABS.filter(([id]) => id !== 'mortgage') : TABS;
  const [active, setActive] = useState<string>(tabs[0][0]);
  useEffect(() => {
    const nodes = tabs.map(([id]) => document.getElementById(id)).filter((node): node is HTMLElement => Boolean(node));
    if (!nodes.length) return undefined;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible?.target?.id) {
        setActive(visible.target.id);
        const link = document.querySelector('.listing-jump-tabs a[href="#' + visible.target.id + '"]');
        if (link instanceof HTMLElement) revealJumpTab(link);
      }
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
          onClick={event => {
            event.preventDefault();
            const node = document.getElementById(id);
            const panel = node instanceof HTMLDetailsElement ? node : node?.closest('details');
            if (panel) panel.open = true;
            const summary = panel?.querySelector('summary');
            const heading = summary && getComputedStyle(summary).display !== 'none' ? summary : node;
            const tabs = document.querySelector('.listing-jump-tabs');
            const header = document.querySelector('.site-chrome');
            if (heading instanceof HTMLElement) {
              const offset = (header?.getBoundingClientRect().height || 64) + (tabs?.getBoundingClientRect().height || 56) + 10;
              const shell = document.querySelector('.prime-app-shell');
              if (shell instanceof HTMLElement) {
                const top = heading.getBoundingClientRect().top - shell.getBoundingClientRect().top + shell.scrollTop - offset;
                shell.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
              } else {
                const top = heading.getBoundingClientRect().top + window.scrollY - offset;
                window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
              }
            }
            history.replaceState(null, '', '#' + id);
            setActive(id);
            const activeLink = document.querySelector('.listing-jump-tabs a[href="#' + id + '"]');
            if (activeLink instanceof HTMLElement) revealJumpTab(activeLink);
          }}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
