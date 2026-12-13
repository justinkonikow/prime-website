import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createCommercialStorageGuard} from '../lib/commercial-storage-guard.mjs';
import {startCommercialRecovery} from '../lib/commercial-inquiry-recovery.mjs';
const env={COMMERCIAL_INTAKE_ENABLED:'1',COMMERCIAL_ROUTING_APPROVED:'1',COMMERCIAL_RECOVERY_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid'};
async function fixture(run){const root=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-disk-mock-'));try{await run(root);}finally{await fs.rm(root,{recursive:true,force:true});}}
test('missing storage is rejected without creating a new empty queue',async()=>fixture(async root=>{
 const queue=path.join(root,'missing');await assert.rejects(createCommercialStorageGuard(queue));await assert.rejects(fs.stat(queue),{code:'ENOENT'});
}));
test('loss and restoration remain latched until deliberate new guard; synthetic record survives',async()=>fixture(async root=>{
 const queue=path.join(root,'queue'),backup=path.join(root,'backup');await fs.mkdir(queue);await fs.writeFile(path.join(queue,'synthetic.txt'),'mock-only');
 const verify=await createCommercialStorageGuard(queue);await verify();await fs.rename(queue,backup);await assert.rejects(verify());await fs.rename(backup,queue);await assert.rejects(verify());
 const reviewed=await createCommercialStorageGuard(queue);await reviewed();assert.equal(await fs.readFile(path.join(queue,'synthetic.txt'),'utf8'),'mock-only');
}));
test('replacement directory and changed symlink target fail identity check',async()=>fixture(async root=>{
 const a=path.join(root,'a'),b=path.join(root,'b'),link=path.join(root,'link');await fs.mkdir(a);await fs.mkdir(b);await fs.symlink(a,link);const verify=await createCommercialStorageGuard(link);await fs.unlink(link);await fs.symlink(b,link);await assert.rejects(verify());
 const original=await createCommercialStorageGuard(a);await fs.rename(a,path.join(root,'saved'));await fs.mkdir(a);await assert.rejects(original());
}));
test('periodic recovery refuses a lost queue instead of accepting mock empty success',async()=>fixture(async root=>{
 const queue=path.join(root,'queue');await fs.mkdir(queue);const verify=await createCommercialStorageGuard(queue);let tick,calls=0;
 const worker=startCommercialRecovery({env:{...env,LEAD_DIRECTORY:queue},schedule:fn=>{tick=fn;return 1},cancel:()=>{},recover:async()=>{await verify();calls++;return {processed:0,corrupt:0}}});
 await worker.runOnce();await fs.rename(queue,path.join(root,'saved'));tick();const result=await worker.runOnce();assert.equal(result.ok,false);assert.equal(calls,1);await worker.stop();
}));
