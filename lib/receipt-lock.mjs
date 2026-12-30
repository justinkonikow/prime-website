import fs from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const local = new Map();
export class ReceiptBusyError extends Error {
  constructor() { super('Inquiry receipt is being processed; retry later.'); this.code='ERECEIPTBUSY'; }
}

// One writer per receipt on the same persistent filesystem, including separate
// Node workers. Never age out a lock: its owner may still be delivering a channel.
// A crashed worker requires inspection, not automatic replay of an uncertain send.
export async function withReceiptLock(file, task, {waitMs=2000,pollMs=25}={}) {
  const prior=local.get(file)||Promise.resolve();
  const run=prior.catch(()=>{}).then(async()=>{
    const lock=file+'.lock'; const deadline=performance.now()+waitMs;
    let handle;
    while(!handle) {
      try { handle=await fs.open(lock,'wx',0o600); }
      catch(error) {
        if(error.code!=='EEXIST')throw error;
        if(performance.now()>=deadline)throw new ReceiptBusyError();
        await delay(Math.min(pollMs,Math.max(1,deadline-performance.now())));
      }
    }
    const identity=await handle.stat();
    const syncDirectory=async()=>{const h=await fs.open(path.dirname(file),'r');try{await h.sync();}finally{await h.close();}};
    try {
      await handle.writeFile('reconcile-before-unlock\n');await handle.sync();await syncDirectory();
      return await task();
    }
    finally {
      await handle.close();
      // Do not remove a replacement lock installed by another actor.
      try {
        const current=await fs.stat(lock);
        if(current.dev!==identity.dev || current.ino!==identity.ino)
          throw Object.assign(Error('Inquiry receipt lock changed; review required.'),{code:'ERECEIPTLOCKCHANGED'});
        await fs.unlink(lock);await syncDirectory();
      } catch(error) {
        if(error.code==='ENOENT')throw Object.assign(Error('Inquiry receipt lock missing; review required.'),{code:'ERECEIPTLOCKCHANGED'});
        throw error;
      }
    }
  });
  local.set(file,run);
  try { return await run; }
  finally { if(local.get(file)===run)local.delete(file); }
}
