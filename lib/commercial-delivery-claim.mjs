// Single-host durable pre-send claim. Never automatically release/replay a claim.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export async function claimCommercialDelivery(directory,channel,reference){
 if(!path.isAbsolute(directory || '') || !UUID.test(reference || '') || !['crm','task','email'].includes(channel))throw Error('Delivery claim identity required');
 const folder=path.join(directory,'.commercial-claims');
 try{await fs.mkdir(folder,{mode:0o700});}catch(error){if(error.code!=='EEXIST')throw error;}
 const syncDirectory=async target=>{const handle=await fs.open(target,'r');try{await handle.sync();}finally{await handle.close();}};
 // Persist the claims directory entry before any provider call.
 await syncDirectory(directory);
 const key=createHash('sha256').update(channel+':'+reference).digest('hex');
 const handle=await fs.open(path.join(folder,key+'.claim'),'wx',0o600);
 try{await handle.writeFile('reconcile-before-replay\n');await handle.sync();}finally{await handle.close();}
 await syncDirectory(folder);
}
