// Candidate destinations only. This allowlist is not provider registration or
// owner approval. Operators must establish both before setting release flags.
export function productionPortalOrigin(value) {
  if (typeof value !== 'string' || !/^https:\/\/(?:www\.)?primebrokerage\.ca\/?$/.test(value))
    throw Error('Exact reviewed production portal origin required');
  return new URL(value).origin;
}
