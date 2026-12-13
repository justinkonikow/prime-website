import { analyticsEnabled, GA_ID } from '../lib/seo-catalog.mjs';
import { AnalyticsGate } from './AnalyticsGate';

export function Analytics() {
  if (!analyticsEnabled()) return null;
  return <AnalyticsGate id={GA_ID} />;
}
