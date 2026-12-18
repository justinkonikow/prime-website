import { VowError } from './vow-client.mjs';

const buckets = new Map();

export function resetVowRateLimits() {
  buckets.clear();
}

export function assertVowRateLimit({ key, limit, windowMs, now = Date.now() }) {
  const name = String(key || '');
  if (!name) throw new VowError(429, 'Too many requests.');
  const current = (buckets.get(name) || []).filter(stamp => now - stamp < windowMs);
  if (current.length >= limit) throw new VowError(429, 'Too many requests. Wait before trying again.');
  current.push(now);
  buckets.set(name, current);
}
