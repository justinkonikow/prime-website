import { NextResponse } from 'next/server';
import { activeAreaCounts, activeTypeCounts } from '../../../lib/active-listings.mjs';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [summary, areas] = await Promise.all([
    activeTypeCounts({ env: process.env }),
    activeAreaCounts({ env: process.env }),
  ]);
  return NextResponse.json(
    {
      available: summary.available,
      live: summary.live,
      reason: summary.reason,
      types: summary.types,
      areas: areas.areas,
    },
    { headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } },
  );
}
