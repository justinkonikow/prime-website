import { NextResponse } from 'next/server';
import { publicGoogleReviews } from '../../../lib/google-reviews.mjs';

export const dynamic = 'force-dynamic';

export async function GET() {
  const payload = await publicGoogleReviews();
  return NextResponse.json(payload, {
    status: 200,
    headers: {
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}
