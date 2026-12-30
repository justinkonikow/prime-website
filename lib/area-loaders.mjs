import { activeAreaSnapshot, activeClassSnapshot, HURON_FARM_CITIES } from './area-stats.mjs';
import { RESIDENTIAL_AREA_SEARCHES } from './area-feeds.mjs';

export const AREA_LOADERS = {
  byron: env => activeAreaSnapshot(RESIDENTIAL_AREA_SEARCHES.byron, { env }),
  'huron-farms': env => activeClassSnapshot('farm', { cities: HURON_FARM_CITIES }, { env }),
  'lake-huron': env => activeAreaSnapshot(RESIDENTIAL_AREA_SEARCHES['lake-huron'], { env }),
  'grand-bend': env => activeAreaSnapshot(RESIDENTIAL_AREA_SEARCHES['grand-bend'], { env }),
  bayfield: env => activeAreaSnapshot(RESIDENTIAL_AREA_SEARCHES.bayfield, { env }),
  'south-huron-farms': env => activeClassSnapshot('farm', { cities: ['South Huron'] }, { env }),
  'london-commercial': env => activeClassSnapshot('commercial', { cities: ['London'], cityPrefix: true, transactions: ['sale', 'lease', 'sale-or-lease'] }, { env }),
  goderich: env => activeAreaSnapshot(RESIDENTIAL_AREA_SEARCHES.goderich, { env }),
  exeter: env => activeAreaSnapshot(RESIDENTIAL_AREA_SEARCHES.exeter, { env }),
  'huron-county': env => activeAreaSnapshot(RESIDENTIAL_AREA_SEARCHES['huron-county'], { env }),
  'elgin-county': env => activeAreaSnapshot(RESIDENTIAL_AREA_SEARCHES['elgin-county'], { env }),
};

export function aggregateOnly(snapshot) {
  return {
    available: Boolean(snapshot?.available),
    count: snapshot?.count ?? null,
    feedMatchCount: Number.isSafeInteger(snapshot?.feedMatchCount) ? snapshot.feedMatchCount : null,
    capped: Boolean(snapshot?.capped),
  };
}
