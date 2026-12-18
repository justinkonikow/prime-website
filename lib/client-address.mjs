// Render appends the connecting client to X-Forwarded-For. The left-most
// value is whatever the caller sent and is not a client address.

const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-f:]{2,45}$/i;

function isIp(value) {
  if (IPV4.test(value)) return value.split('.').every(part => Number(part) <= 255);
  return value.includes(':') && IPV6.test(value);
}

export function clientAddress(request, env = process.env) {
  const parts = String(request?.headers?.get?.('x-forwarded-for') || '')
    .split(',')
    .map(part => part.trim())
    .filter(isIp);
  const configured = Number(env?.TRUSTED_PROXY_HOPS);
  const hops = Math.max(1, Math.min(5, Number.isFinite(configured) && configured > 0 ? configured : 1));
  if (!parts.length) return 'local';
  return parts[Math.max(0, parts.length - hops)];
}
