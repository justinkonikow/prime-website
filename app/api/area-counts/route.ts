import { NextResponse } from 'next/server';
import { AREA_LOADERS, aggregateOnly } from '../../../lib/area-loaders.mjs';

export async function GET(request: Request) {
  const area = new URL(request.url).searchParams.get('area') || '';
  const names = area ? [area] : Object.keys(AREA_LOADERS);
  const areas: Record<string, ReturnType<typeof aggregateOnly>> = {};
  for (const name of names) {
    const load = AREA_LOADERS[name as keyof typeof AREA_LOADERS];
    if (!load) return NextResponse.json({ ok: false }, { status: 404 });
    areas[name] = aggregateOnly(await load(process.env));
  }
  return NextResponse.json({ areas }, {
    headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
  });
}
