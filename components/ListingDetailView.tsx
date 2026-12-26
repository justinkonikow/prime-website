import type { ReactNode } from 'react';
import { ListingActions } from './ListingActions';
import { ListingFacts, type ListingFactFields } from './ListingFacts';
import { ListingGallery, ListingMobileBar } from './ListingGallery';
import { ListingJumpTabs } from './ListingJumpTabs';
import { ListingMap } from './ListingMap';
import { ListingSaveShare } from './ListingSaveShare';
import { ListingCard, type ListingCardData } from './ListingCard';
import { MortgageEstimate } from './MortgageEstimate';
import { SoldPrompt } from './SoldPrompt';
import { ViewGate } from './ViewGate';
import { communityHref } from '../lib/listing-detail.mjs';

type DetailListing = ListingFactFields & {
  id: string;
  lat?: number | null;
  lng?: number | null;
};

export function ListingDetailView({
  listing,
  photos,
  similar = [],
  specialist,
  sold = false,
  notices = null,
  back = null,
}: {
  listing: DetailListing | (ListingFactFields & { id: string; lat?: number | null; lng?: number | null; rooms?: ListingFactFields['rooms']; openHouses?: ListingFactFields['openHouses'] });
  photos: string[];
  similar?: ListingCardData[];
  specialist: { label: string; email: string; contact: string };
  sold?: boolean;
  notices?: ReactNode;
  back?: ReactNode;
}) {
  const place = communityHref(listing.city, listing.cityRegion);
  const mapHref = '/listings/?view=map' + (listing.city ? '&city=' + encodeURIComponent(listing.city) : '');
  const lease = listing.transactionType === 'For Lease' || listing.transactionType === 'For Sale or Lease';
  return (
    <main className="page listing-detail" data-listing-detail="true">
      {back}
      {photos.length ? (
        <ListingGallery
          photos={photos}
          status={sold ? 'Sold' : lease ? 'For Lease' : 'For Sale'}
          daysOnMarket={listing.daysOnMarket ?? null}
          openHouse={Boolean(listing.openHouses && listing.openHouses.length)}
          mapHref={mapHref}
        />
      ) : (
        <p className="notice">Photos appear here when the public feed includes them for this listing.</p>
      )}
      <div className="listing-header-row">
        <ListingFacts listing={listing} part="header" sold={sold} />
        <ListingSaveShare listingId={listing.id} address={listing.address || ''} />
      </div>
      <ListingFacts listing={listing} part="specs" sold={sold} />
      <ListingJumpTabs sold={sold} />
      <div className="listing-detail-grid">
        <div className="listing-detail-main" data-listing-main="true">
          <ListingFacts listing={listing} part="overview" sold={sold} />
          <details className="listing-accordion" open>
            <summary>Property Details</summary>
            <ListingFacts listing={listing} part="details" sold={sold} />
          </details>
          <details className="listing-accordion" open>
            <summary>Rooms</summary>
            <ListingFacts listing={listing} part="rooms" sold={sold} />
          </details>
          <details className="listing-accordion" open>
            <summary>Map & Neighbourhood</summary>
            <section id="map-neighbourhood" className="listing-section">
              <h2>Map & Neighbourhood</h2>
              {listing.lat != null && listing.lng != null ? (
                <ListingMap id={listing.id} lat={listing.lat} lng={listing.lng} listOfficeName={listing.listOfficeName} listPrice={sold ? listing.soldPrice : listing.listPrice} />
              ) : <p>A map pin is not available for this listing.</p>}
              <p><a href={mapHref}>View in full Map Search</a></p>
              <p><a href={place.href}>{place.label} homes and area guide</a></p>
            </section>
          </details>
          {!sold && !lease && listing.listPrice != null ? (
            <details className="listing-accordion" open>
              <summary>Mortgage</summary>
              <MortgageEstimate price={listing.listPrice} taxAnnual={listing.taxAnnualAmount} condoFee={listing.associationFee} />
            </details>
          ) : null}
          {!sold ? <SoldPrompt area={listing.city || ''} /> : null}
          <details className="listing-accordion" open>
            <summary>Similar Homes</summary>
            <section id="similar-homes" className="listing-section" data-similar-homes="true">
              <h2>Similar Homes</h2>
              {similar.length ? (
                <div className="listing-card-grid listing-similar-grid">
                  {similar.map(row => (
                    <ListingCard key={row.id} listing={row} href={(sold ? '/sold/' : '/listings/') + row.id + '/'} eager />
                  ))}
                </div>
              ) : <p>No other listings were returned for this area.</p>}
            </section>
          </details>
          {notices}
        </div>
        <div className="listing-detail-aside">
          {sold ? (
            <aside className="listing-lead-card sold-valuation-card" data-lead-card="true">
              <h2>Thinking of selling nearby?</h2>
              <p>Get your free home valuation from the PRIME team.</p>
              <a className="button" href="/sellers/">Get your free home valuation</a>
              <p><a href="/our-team/">Meet the team</a></p>
            </aside>
          ) : (
            <ListingActions
              listingId={listing.id}
              city={listing.city || ''}
              address={listing.address || ''}
              specialist={specialist}
            />
          )}
        </div>
      </div>
      {!sold ? <ViewGate /> : null}
      <ListingMobileBar mode={sold ? 'sold' : 'active'} />
    </main>
  );
}
