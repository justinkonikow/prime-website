import { AREA_LOADERS, aggregateOnly } from '../lib/area-loaders.mjs';

export async function AreaCount({ area, label }: { area: string; label: string }) {
  const load = AREA_LOADERS[area as keyof typeof AREA_LOADERS];
  if (!load) return null;
  try {
    const stats = aggregateOnly(await load(process.env));
    if (!stats.available || stats.capped || !Number.isSafeInteger(stats.count) || (stats.count ?? 0) < 1) return null;
    return <p className="pilot-stat"><strong>{stats.count.toLocaleString('en-CA')}</strong> {label}</p>;
  } catch {
    return null;
  }
}
