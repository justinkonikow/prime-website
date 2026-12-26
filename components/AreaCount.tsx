import { AREA_LOADERS, aggregateOnly } from '../lib/area-loaders.mjs';
import { AreaCountLine } from '../lib/area-count-line.mjs';

export async function AreaCount({ area, label }: { area: string; label: string }) {
  const load = AREA_LOADERS[area as keyof typeof AREA_LOADERS];
  if (!load) return null;
  try {
    const stats = aggregateOnly(await load(process.env));
    if (!stats.available || stats.capped || !Number.isSafeInteger(stats.count) || (stats.count ?? 0) < 1) return null;
    return <AreaCountLine count={stats.count as number} label={label} />;
  } catch {
    return null;
  }
}
