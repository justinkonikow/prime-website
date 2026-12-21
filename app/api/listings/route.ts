import { NextResponse } from 'next/server';
import { searchActiveListings } from '../../../lib/active-listings.mjs';

function headers(cacheable: boolean) {
  return {
    'cache-control': cacheable ? 'public, s-maxage=60, stale-while-revalidate=300' : 'no-store',
    'x-robots-tag': 'noindex, nofollow',
  };
}

export async function GET(request: Request) {
  const query = Object.fromEntries(new URL(request.url).searchParams);
  delete query.primeOnly;
  if (query.q && !query.asset && !query.transaction) {
    query.asset = 'all';
    query.transaction = 'all';
  }
  const result = await searchActiveListings(query, { env: process.env });
  return NextResponse.json({
    available: result.available,
    live: result.live,
    count: result.count,
    listings: result.listings,
    refreshedAt: result.refreshedAt,
    capped: result.capped,
    reason: result.reason,
    error: result.error,
  }, { headers: headers(result.available === true) });
}
