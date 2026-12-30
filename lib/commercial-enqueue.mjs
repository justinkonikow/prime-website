import {assertCommercialRecord} from './commercial-record-validation.mjs';
// Isolated prototype: durable enqueue only, no provider access. Not runtime default yet.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {validateLead,routeLead,deliveryConfiguration} from './leads.mjs';
import {withCommercialOperation} from './commercial-operation-lock.mjs';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export async function inspectCommercialEnqueue(directory){
 const names=await fs.readdir(directory);
 return {records:names.filter(n=>n.endsWith('.json')).length,orphanCandidates:names.filter(n=>n.startsWith('.commercial-enqueue-') && n.endsWith('.tmp')).length};
}
function validRecord(record){try{assertCommercialRecord(record);return true;}catch{return false;}}
export async function enqueueCommercialLead(raw,{env,directory=env?.LEAD_DIRECTORY,now=Date.now(),maxPending=1000}={}){
 if(env?.COMMERCIAL_ENQUEUE_EXCLUSIVE_APPROVED!=='1')throw Error('Exclusive enqueue architecture review required');
 if(!Number.isInteger(maxPending) || maxPending<1)throw Error('Invalid queue capacity');
 if(!path.isAbsolute(directory || '') || env?.PRIME_TEST_MODE==='1' || !deliveryConfiguration(env).ready)throw Error('Live queue configuration required');
 const lead=validateLead(raw),fingerprint=createHash('sha256').update('live:'+JSON.stringify(lead)).digest('hex');
 const file=path.join(directory,fingerprint+'.json');
 const save=async()=>{
  const inventory=await inspectCommercialEnqueue(directory);
  if(inventory.orphanCandidates)throw Error('Orphan queue data requires reconciliation');
  let existing;try{existing=JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
  if(existing){if(!validRecord(existing))throw Error('Queue review required');return {status:existing.delivered?200:202,body:{ok:true,reference:existing.id,testOnly:false,queued:!existing.delivered,duplicate:true}};}
  // Conservative bound counts completed receipts too; no implicit cleanup or overflow.
  if(inventory.records+inventory.orphanCandidates>=maxPending)throw Error('Queue capacity reached');
  const id=randomUUID(),entry={id,createdAt:now,lead,route:routeLead(lead),testOnly:false,stableIntake:false,delivered:false,channels:{crm:{done:false,attempts:0},email:{done:false,attempts:0},followup:{done:false,attempts:0}}};
  const tmp=path.join(directory,'.commercial-enqueue-'+randomUUID()+'.tmp');let handle;
  try{
   handle=await fs.open(tmp,'wx',0o600);await handle.writeFile(JSON.stringify(entry));await handle.sync();await handle.close();handle=null;
   await fs.link(tmp,file); // Atomic no-overwrite publication; worker never sees partial JSON.
   const dir=await fs.open(directory,'r');try{await dir.sync();}finally{await dir.close();}
   return {status:202,body:{ok:true,reference:id,testOnly:false,queued:true,duplicate:false}};
  }finally{if(handle)await handle.close();await fs.unlink(tmp).catch(()=>{});}
 };
 // Bounded lock contention waits before accepting anything; never replay an executed operation.
 for(let attempt=0;attempt<100;attempt++){
  let entered=false;
  try{return await withCommercialOperation(directory,()=>{entered=true;return save();},{name:'.commercial-enqueue.lock'});}
  catch(error){if(entered || error.code!=='EEXIST' || attempt===99)throw error;await new Promise(r=>setTimeout(r,10));}
 }
}
