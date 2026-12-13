import { NextResponse } from 'next/server';
import { AREA_LOADERS } from '../../../lib/area-loaders.mjs';

function card(listing: { id: string; address: string | null; city: string | null; listPrice: number | null; listOfficeName: string }) {
  return {
    id: listing.id,
    address: listing.address,
    city: listing.city,
    listPrice: listing.listPrice,
    listOfficeName: listing.listOfficeName,
  };
}

export async function GET(request: Request) {
  const area = new URL(request.url).searchParams.get('area') || '';
  const load = AREA_LOADERS[area as keyof typeof AREA_LOADERS];
  if (!load) return NextResponse.json({ available: false, count: null, capped: false, listings: [] }, { status: 404 });
  const snapshot = await load(process.env);
  const listings = Array.isArray(snapshot.listings) ? snapshot.listings.slice(0, 6).map(card) : [];
  return NextResponse.json({
    available: Boolean(snapshot.available),
    count: snapshot.count,
    capped: Boolean(snapshot.capped),
    listings,
  }, {
    headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
  });
}
