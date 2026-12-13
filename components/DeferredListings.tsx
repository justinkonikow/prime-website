'use client';

import { useEffect, useState } from 'react';
import { ActiveClassList } from './ActiveClassList';

type Card = {
  id: string;
  address: string | null;
  city: string | null;
  listPrice: number | null;
  listOfficeName: string;
};

type Payload = {
  available: boolean;
  count: number | null;
  capped: boolean;
  listings: Card[];
};

export function DeferredListings({
  area,
  heading,
  statLabel,
  emptyNote,
}: {
  area: string;
  heading: string;
  statLabel: string;
  emptyNote: string;
}) {
  const [payload, setPayload] = useState<Payload | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/area-listings/?area=' + encodeURIComponent(area), { signal: controller.signal })
      .then(response => response.json())
      .then(data => {
        setPayload({
          available: Boolean(data.available),
          count: Number.isFinite(data.count) ? data.count : null,
          capped: Boolean(data.capped),
          listings: Array.isArray(data.listings) ? data.listings : [],
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) setPayload({ available: false, count: null, capped: false, listings: [] });
      });
    return () => controller.abort();
  }, [area]);

  if (!payload) return <p role="status">Listings load here after the form.</p>;
  const count = payload.count ?? 0;
  if (!payload.available || count < 1) return <p className="pilot-empty">{emptyNote}</p>;
  return (
    <>
      {!payload.capped ? <p className="pilot-stat"><strong>{count.toLocaleString('en-CA')}</strong> {statLabel}</p> : <p className="pilot-note">A selection of current listings.</p>}
      <ActiveClassList listings={payload.listings} heading={heading} selection={Boolean(payload.capped)} />
    </>
  );
}
