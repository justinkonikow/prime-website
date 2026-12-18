import { NextResponse } from 'next/server';
import { searchActiveResidential } from '../../../lib/active-listings.mjs';

function headers() {
  return {
    'cache-control': 'no-store',
    'x-robots-tag': 'noindex, nofollow',
  };
}

export async function GET(request: Request) {
  const query = Object.fromEntries(new URL(request.url).searchParams);
  delete query.primeOnly;
  const result = await searchActiveResidential(query, { env: process.env });
  return NextResponse.json({
    available: result.available,
    live: result.live,
    count: result.count,
    listings: result.listings,
    refreshedAt: result.refreshedAt,
    capped: result.capped,
    reason: result.reason,
    error: result.error,
  }, { headers: headers() });
}
