import { activeAreaSnapshot, activeClassSnapshot, HURON_FARM_CITIES } from './area-stats.mjs';

export const AREA_LOADERS = {
  byron: env => activeAreaSnapshot([{ q: 'Byron' }], { env }),
  'huron-farms': env => activeClassSnapshot('farm', { cities: HURON_FARM_CITIES }, { env }),
  'lake-huron': env => activeAreaSnapshot([{ city: 'Lambton Shores' }, { city: 'South Huron' }, { city: 'Bluewater' }], { env }),
  'grand-bend': env => activeAreaSnapshot([{ city: 'Lambton Shores', community: 'Grand Bend' }], { env }),
  bayfield: env => activeAreaSnapshot([{ city: 'Bluewater', community: 'Bayfield' }], { env }),
  'south-huron-farms': env => activeClassSnapshot('farm', { cities: ['South Huron'] }, { env }),
  'london-commercial': env => activeClassSnapshot('commercial', { cities: ['London'], cityPrefix: true, transactions: ['sale', 'lease', 'sale-or-lease'] }, { env }),
  goderich: env => activeAreaSnapshot([{ city: 'Goderich' }, { city: 'Central Huron' }, { city: 'Ashfield' }], { env }),
  exeter: env => activeAreaSnapshot([{ city: 'South Huron', community: 'Exeter' }], { env }),
};

export function aggregateOnly(snapshot) {
  return {
    available: Boolean(snapshot?.available),
    count: snapshot?.count ?? null,
    feedMatchCount: Number.isSafeInteger(snapshot?.feedMatchCount) ? snapshot.feedMatchCount : null,
    capped: Boolean(snapshot?.capped),
  };
}
