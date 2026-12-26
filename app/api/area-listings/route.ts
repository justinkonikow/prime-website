import { NextResponse } from 'next/server';
import { AREA_LOADERS } from '../../../lib/area-loaders.mjs';
import { loadAreaBoard } from '../../../lib/area-board.mjs';

const EMPTY = { available: false, capped: false, listings: [], hasCoordinates: false };

export async function GET(request: Request) {
  const url = new URL(request.url);
  const area = url.searchParams.get('area') || '';
  const city = url.searchParams.get('city') || '';
  const known = Boolean(area && area in AREA_LOADERS);
  if (!known && !/^[A-Za-z][A-Za-z .'-]{0,60}$/.test(city)) {
    return NextResponse.json(EMPTY, { status: 404, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } });
  }
  const snapshot = await loadAreaBoard({
    area: known ? area : '',
    city,
    community: url.searchParams.get('community') || '',
    type: url.searchParams.get('type') || 'residential',
    minPrice: url.searchParams.get('minPrice') || '',
    maxPrice: url.searchParams.get('maxPrice') || '',
    beds: url.searchParams.get('beds') || '',
  }, { env: process.env });
  return NextResponse.json({
    available: Boolean(snapshot.available),
    capped: Boolean(snapshot.capped),
    listings: Array.isArray(snapshot.listings) ? snapshot.listings : [],
    hasCoordinates: Boolean(snapshot.hasCoordinates),
  }, {
    headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
  });
}
