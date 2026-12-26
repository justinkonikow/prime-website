'use client';

import { useEffect, useState } from 'react';

type SavedSearch = { area?: string; asset?: string; sourcePage?: string; at?: string };

export function SavedSearches() {
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    fetch('/api/account/searches/')
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        if (!data || data.signedIn !== true) return;
        setSignedIn(true);
        setSearches(Array.isArray(data.searches) ? data.searches : []);
      })
      .catch(() => {});
  }, []);

  return (
    <section className="saved-searches" data-saved-searches="true">
      <h2>Saved searches</h2>
      {signedIn && searches.length ? (
        <ul>
          {searches.map((search, index) => (
            <li key={(search.sourcePage || '') + (search.area || '') + index}>
              <strong>{search.area || 'Watched search'}</strong>
              {search.asset ? <span>{search.asset}</span> : null}
              {search.sourcePage ? <a href={search.sourcePage}>Open the search</a> : null}
            </li>
          ))}
        </ul>
      ) : <p>Searches you ask PRIME to watch appear here. They do not send automated listing emails.</p>}
    </section>
  );
}
