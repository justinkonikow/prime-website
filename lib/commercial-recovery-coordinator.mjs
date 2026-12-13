// Prototype coordination only. No default provider consumer; not connected to runtime.
import fs from 'node:fs/promises';
import {withCommercialOperation} from './commercial-operation-lock.mjs';
import {inspectCommercialEnqueue} from './commercial-enqueue.mjs';
export async function coordinateCommercialRecovery({directory,env,consumeSnapshot,maxRecords=1000}){
 if(env?.COMMERCIAL_ENQUEUE_EXCLUSIVE_APPROVED!=='1' || env?.COMMERCIAL_RETENTION_APPROVED!=='1' || typeof consumeSnapshot!=='function')throw Error('Reviewed recovery consumer required');
 if(!Number.isSafeInteger(maxRecords) || maxRecords<1)throw Error('Invalid scan bound');
 // Global order: delivery lock then enqueue lock. Producers acquire enqueue only.
 return withCommercialOperation(directory,async()=>{
  const records=await withCommercialOperation(directory,async()=>{
   const inventory=await inspectCommercialEnqueue(directory);
   if(inventory.orphanCandidates || (await fs.readdir(directory)).some(n=>n.endsWith('.tmp')))throw Error('Orphan queue data requires reconciliation');
   if(inventory.records>maxRecords)throw Error('Queue scan bound exceeded');
   return (await fs.readdir(directory)).filter(n=>n.endsWith('.json')).sort();
  },{name:'.commercial-enqueue.lock'});
  // Producer lock released. Consumer MUST use this frozen list, not rescan the live directory.
  return consumeSnapshot(Object.freeze(records));
 });
}
