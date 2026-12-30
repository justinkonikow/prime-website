// Read-only identity guard. Never creates a directory or silently accepts a replacement.
import fs from 'node:fs/promises';
import path from 'node:path';
export async function createCommercialStorageGuard(directory) {
  if(!path.isAbsolute(directory || ''))throw Error('Absolute existing storage required');
  const identity=async()=>{
    const resolved=await fs.realpath(directory),stat=await fs.stat(directory);
    if(!stat.isDirectory())throw Error('Storage is not a directory');
    return {resolved,dev:stat.dev,ino:stat.ino};
  };
  const original=await identity();let failed=false;
  return async()=>{
    if(failed)throw Error('Storage review required');
    try {
      const current=await identity();
      if(current.resolved!==original.resolved || current.dev!==original.dev || current.ino!==original.ino)throw Error('Storage identity changed');
    } catch {failed=true;throw Error('Storage review required');}
  };
}
