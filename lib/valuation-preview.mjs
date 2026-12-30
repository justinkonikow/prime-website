const FLAGS = new Set(['thanks', 'curious', 'plan', 'soon', 'contact', 'session']);
const TIMELINE_ALIAS = new Set(['soon', 'plan', 'curious']);

function one(value) {
  return typeof value === 'string' ? value : '';
}

// Preview flags render a sample screen. They never change a real submit.
export function valuationPreview(query = {}) {
  const preview = one(query.preview);
  if (!FLAGS.has(preview)) return '';
  const timeline = one(query.timeline);
  if (preview === 'thanks' && TIMELINE_ALIAS.has(timeline)) return timeline;
  return preview;
}
