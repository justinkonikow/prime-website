import { analyticsEnabled, previewAnalyticsEnabled, GA_ID } from '../lib/seo-catalog.mjs';
import { AnalyticsGate } from './AnalyticsGate';

export function Analytics() {
  const live = analyticsEnabled();
  const debug = !live && previewAnalyticsEnabled();
  if (!live && !debug) return null;
  return <AnalyticsGate id={GA_ID} debug={debug} />;
}
