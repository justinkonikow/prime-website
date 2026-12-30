// One operation per shared queue, across processes. Stale locks require reconciliation.
import fs from 'node:fs/promises';
import path from 'node:path';
export async function withCommercialOperation(directory,operation,{name='.commercial-operation.lock'}={}){
 if(!path.isAbsolute(directory || ''))throw Error('Absolute Commercial queue required');
 if(!['.commercial-operation.lock','.commercial-enqueue.lock'].includes(name))throw Error('Invalid lock name');
 const file=path.join(directory,name);
 const handle=await fs.open(file,'wx',0o600);const identity=await handle.stat();
 const syncDirectory=async()=>{const h=await fs.open(directory,'r');try{await h.sync();}finally{await h.close();}};
 try {
  await handle.writeFile('reconcile-before-unlock\n');await handle.sync();await syncDirectory();
  return await operation();
 } finally {
  await handle.close();
  // Only remove this operation's lock, never a substituted/recreated one.
  const current=await fs.stat(file);
  if(current.ino!==identity.ino || current.dev!==identity.dev)throw Error('Commercial lock identity changed');
  await fs.unlink(file);await syncDirectory();
 }
}
