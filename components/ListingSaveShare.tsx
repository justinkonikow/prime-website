'use client';

import { useEffect, useState } from 'react';

const FAVOURITES = 'prime-favourites';

export function ListingSaveShare({ listingId, address }: { listingId: string; address: string }) {
  const [saved, setSaved] = useState(false);
  const [shareNote, setShareNote] = useState('');

  useEffect(() => {
    try {
      const current = JSON.parse(localStorage.getItem(FAVOURITES) || '[]');
      setSaved(Array.isArray(current) && current.includes(listingId));
    } catch {
      setSaved(false);
    }
  }, [listingId]);

  function toggleFavourite() {
    try {
      const current = JSON.parse(localStorage.getItem(FAVOURITES) || '[]');
      const next = Array.isArray(current) ? current.filter((item: string) => item !== listingId) : [];
      if (!saved) next.push(listingId);
      localStorage.setItem(FAVOURITES, JSON.stringify(next.slice(0, 50)));
      setSaved(!saved);
      window.dispatchEvent(new Event('prime-favourites'));
    } catch {
      setSaved(false);
    }
  }

  async function shareListing() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: address || 'PRIME listing', url });
      else await navigator.clipboard.writeText(url);
      setShareNote('Listing link ready to share.');
    } catch {
      setShareNote('Copy the page address to share this listing.');
    }
  }

  return (
    <div className="listing-header-actions" data-header-actions="true">
      <button type="button" onClick={toggleFavourite}>{saved ? 'Saved' : 'Save'}</button>
      <button type="button" className="secondary" onClick={shareListing}>Share</button>
      {shareNote ? <p role="status">{shareNote}</p> : null}
    </div>
  );
}
