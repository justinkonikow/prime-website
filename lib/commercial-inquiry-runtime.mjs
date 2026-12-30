// Prepared composition only. No import-time listener, queue access or background job.
import {createCommercialInquiryServer} from './commercial-inquiry-http.mjs';
import {startCommercialRecovery} from './commercial-inquiry-recovery.mjs';
import {probeLeadStorage} from './storage.mjs';
import {queueSummary} from './leads.mjs';
import {acceptCommercialLead,recoverCommercialLeads} from './commercial-delivery.mjs';
import {createCommercialStorageGuard} from './commercial-storage-guard.mjs';
export async function startCommercialRuntime({env,host='127.0.0.1',port=0,probe=probeLeadStorage,summary=queueSummary,accept=acceptCommercialLead,recover=recoverCommercialLeads,storageGuardFactory=createCommercialStorageGuard,serverFactory=createCommercialInquiryServer,recoveryFactory=startCommercialRecovery,onState=()=>{}}={}) {
  if(!env || env.COMMERCIAL_RUNTIME_APPROVED!=='1')throw Error('Separate Commercial runtime approval required');
  // Recovery validates all delivery/routing/test/storage gates before any probe or listener.
  let latest={state:'starting'},worker,server,closed=false;
  let storageFault;
  const storageReasons={ENOSPC:'storage-full',EDQUOT:'storage-quota',EROFS:'storage-read-only',EACCES:'storage-permission',EIO:'storage-io',QUEUE_REVIEW:'queue-review'};
  let verifyStorage=async()=>{throw Error('Storage not verified');};
  const guarded=operation=>async(...args)=>{
    try {if(storageFault)throw Object.assign(Error('Storage review required'),{code:storageFault});await verifyStorage();const result=await operation(...args);await verifyStorage();return result;}
    catch(error){if(storageReasons[error?.code])storageFault=error.code;record({state:'needs-review',...(storageFault?{reason:storageReasons[storageFault]}:{})});throw error;}
  };
  const record=state=>{latest=state;try{onState(state);}catch{/* Observer must not interrupt recovery. */}};
  const recoveryResult=result=>record(storageFault?{state:'needs-review',reason:storageReasons[storageFault]}:result.ok?{state:(result.corrupt || result.manual)?'needs-review':'running',corrupt:result.corrupt,manual:result.manual || 0}:{state:'needs-review'});
  try {
    worker=recoveryFactory({env,onResult:recoveryResult,recover:guarded(async(...args)=>{const result=await recover(...args);if(result.corrupt>0){storageFault='QUEUE_REVIEW';throw Object.assign(Error('Queue review required'),{code:storageFault});}return result;})});
    verifyStorage=await storageGuardFactory(env.LEAD_DIRECTORY);
    const storage=await probe(env.LEAD_DIRECTORY);
    await verifyStorage();
    if(storage.writable!==true)throw Error('Storage unavailable');
    const recovered=await worker.runOnce();
    if(!recovered.ok)throw Error('Startup recovery unavailable');
    server=serverFactory({env,accept:guarded(accept)});
    await new Promise((resolve,reject)=>{
      server.once('error',reject);server.listen(port,host,()=>{server.off('error',reject);resolve();});
    });
    record({state:(recovered.corrupt || recovered.manual)?'needs-review':'running',corrupt:recovered.corrupt,manual:recovered.manual || 0});
  } catch {
    if(worker)await worker.stop();
    if(server?.listening)await new Promise(resolve=>server.close(resolve));
    record({state:'blocked'});throw Error('Commercial runtime startup blocked; inspect storage, recovery and approved configuration.');
  }
  return {
    address:()=>server.address(),
    state:()=>({...latest}),
    inspect:async()=>{
      if(closed)return {state:'stopped'};
      try{const q=await guarded(summary)(env.LEAD_DIRECTORY);return {state:(q.needsReview || q.corrupt)?'needs-review':latest.state,pending:q.pending,needsReview:q.needsReview,corrupt:q.corrupt};}
      catch{return {state:'needs-review'};}
    },
    stop:async()=>{if(closed)return;closed=true;
      // Stop accepting first; drain responses before stopping pending queue work.
      await new Promise(resolve=>{server.close(resolve);server.closeIdleConnections?.();});
      await worker.stop();record({state:'stopped'});
    },
  };
}
