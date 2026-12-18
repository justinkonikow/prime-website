import { NextResponse } from 'next/server';
import { getActiveResidentialListing } from '../../../../lib/active-listings.mjs';

const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };

export async function GET(_request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  const result = await getActiveResidentialListing(key, { env: process.env });
  return NextResponse.json({
    available: result.available,
    live: result.live,
    listing: result.listing,
    refreshedAt: result.refreshedAt,
    error: result.error,
  }, { status: result.listing ? 200 : result.available ? 404 : 503, headers });
}
