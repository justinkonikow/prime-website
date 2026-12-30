import { NextResponse } from 'next/server';
import { qualifiedAssetPaths } from '../../../lib/asset-qualify.mjs';

export const dynamic = 'force-dynamic';

export async function GET() {
  const paths = await qualifiedAssetPaths();
  return NextResponse.json(
    { count: paths.length, paths },
    { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
  );
}
