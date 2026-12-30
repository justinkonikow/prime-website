// Explicit lifecycle helper. Importing this module starts no jobs.
import path from 'node:path';
import {retryPending, deliveryConfiguration} from './leads.mjs';
export function startCommercialRecovery({env=process.env,recover=retryPending,onResult=()=>{},schedule=setInterval,cancel=clearInterval,intervalMs=30000}={}) {
  if(env.COMMERCIAL_INTAKE_ENABLED!=='1' || env.COMMERCIAL_ROUTING_APPROVED!=='1' || env.COMMERCIAL_RECOVERY_APPROVED!=='1' ||
     env.PRIME_TEST_MODE==='1' || !deliveryConfiguration(env).ready || !path.isAbsolute(env.LEAD_DIRECTORY || '')) {
    throw Error('Commercial recovery is not approved/configured for this runtime');
  }
  if(!Number.isFinite(intervalMs) || intervalMs<30000)throw Error('Recovery interval too short');
  let stopped=false,started=false,pending;
  const report=result=>{try{onResult(result);}catch{/* Observer failures must not interrupt recovery. */}};
  const runOnce=()=>{
    if(stopped)return Promise.resolve({stopped:true});
    started=true;
    if(pending)return pending;
    pending=Promise.resolve().then(()=>recover({env,directory:env.LEAD_DIRECTORY})).then(result=>{
      const summary={ok:true,processed:Number(result.processed)||0,corrupt:Number(result.corrupt)||0,manual:Number(result.manual)||0};report(summary);return summary;
    }).catch(()=>{const summary={ok:false,error:'Recovery needs operator review'};report(summary);return summary;}).finally(()=>{pending=undefined;});
    return pending;
  };
  const timer=schedule(()=>{if(started)void runOnce();},intervalMs);timer?.unref?.();
  // Caller explicitly runs the startup scan after storage and deployment checks.
  return {runOnce,stop:async()=>{stopped=true;cancel(timer);if(pending)await pending;}};
}
