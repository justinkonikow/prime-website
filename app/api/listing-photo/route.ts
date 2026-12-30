import { NextResponse } from 'next/server';
import { fetchListingPhotos } from '../../../lib/active-listings.mjs';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get('key') || '';
  const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(key)) return NextResponse.json({ photo: '' }, { headers });
  const photos = await fetchListingPhotos(key, { env: process.env });
  const photo = photos.find(src => src.startsWith('https://')) || '';
  return NextResponse.json({ photo }, { headers });
}
