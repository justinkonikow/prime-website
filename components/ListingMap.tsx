'use client';

import { MapCanvas } from './MapCanvas';

export function ListingMap({
  id,
  lat,
  lng,
  listOfficeName,
  listPrice,
}: {
  id: string;
  lat: number;
  lng: number;
  listOfficeName: string;
  listPrice?: number | null;
}) {
  return (
    <div className="listing-map" data-listing-map="true">
      <MapCanvas
        pins={[{
          id,
          lat,
          lng,
          listOfficeName,
          listPrice,
          priceLabel: listPrice == null ? undefined : new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(listPrice),
        }]}
        onBounds={() => {}}
        onSelect={() => {}}
        fitPinsOnLoad
        initialView={{ lng, lat, zoom: 13 }}
      />
    </div>
  );
}
