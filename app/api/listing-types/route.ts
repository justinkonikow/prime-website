import { NextResponse } from 'next/server';
import { activeTypeCounts } from '../../../lib/active-listings.mjs';

export const dynamic = 'force-dynamic';

export async function GET() {
  const summary = await activeTypeCounts({ env: process.env });
  return NextResponse.json(
    {
      available: summary.available,
      live: summary.live,
      reason: summary.reason,
      types: summary.types,
    },
    { headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } },
  );
}
