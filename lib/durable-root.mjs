import fs from 'node:fs';
import path from 'node:path';

export const DISK_MOUNT = '/var/data/prime-website';

export function durableRoot(env = process.env) {
  const configured = String(env.PRIME_DATA_DIR || '').trim();
  if (configured) return path.resolve(configured);
  try {
    if (fs.existsSync(DISK_MOUNT) && fs.statSync(DISK_MOUNT).isDirectory()) return DISK_MOUNT;
  } catch { /* the mount is absent outside the prototype service */ }
  return '';
}

export function durableChild(name, env = process.env) {
  const root = durableRoot(env);
  return root ? path.join(root, name) : '';
}
