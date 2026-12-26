'use client';

import { useEffect, useState } from 'react';
import { readFavouriteIds, writeFavouriteIds } from '../lib/saved-homes.mjs';

export function SavedHomes() {
  const [homes, setHomes] = useState<string[]>([]);

  useEffect(() => {
    const local = readFavouriteIds();
    setHomes(local);
    fetch('/api/account/saved/')
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        const remote = data && Array.isArray(data.homes) ? data.homes.filter((item: unknown) => typeof item === 'string') : [];
        const merged = writeFavouriteIds([...remote, ...local]);
        setHomes(merged);
      })
      .catch(() => {});
    const sync = () => setHomes(readFavouriteIds());
    window.addEventListener('prime-favourites', sync);
    return () => window.removeEventListener('prime-favourites', sync);
  }, []);

  return (
    <section className="saved-homes" data-saved-homes="true">
      <h2>Saved homes</h2>
      {homes.length ? (
        <ul>
          {homes.map(id => (
            <li key={id}><a href={'/listings/' + encodeURIComponent(id) + '/'}>{id}</a></li>
          ))}
        </ul>
      ) : <p>Homes you save from search or a listing page appear here.</p>}
    </section>
  );
}
