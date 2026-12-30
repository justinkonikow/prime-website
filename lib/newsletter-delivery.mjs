import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {withReceiptLock} from './receipt-lock.mjs';
import {MAIN_AUDIENCE,DEALS_INTEREST,DEALS_COPY,OPTIN_VERSION} from './newsletter-request.mjs';

const OWNERS=new Set(['info@primebrokerage.ca','shannongrogan@yahoo.ca','jkonikow@gmail.com']);
const terminal=new Set(['pending_confirmation','existing_subscription_verified','held','manual_review']);
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Local orchestration only: no credentials, provider implementation, public
// endpoint or automatic queue drain. Production mode is deliberately unsupported.
// guardedDeliver MUST reuse the current all-nine-audience/full-note/local-hold
// guard immediately before any provider write, protect newer removals, and write
// only this interest (new addresses pending DOI). authorize is release-control
// evidence, not a substitute for that subscriber guard. readback is independent
// provider verification. No boolean result can establish email/CRM delivery.
function validRequest(entry) {
  const r=entry?.newsletterRequest,s=r?.selection;
  if(typeof entry?.id!=='string' || entry.testOnly!==false || r?.testOnly!==false ||
    r?.receiptId!==entry.id || r.state!=='requested_not_confirmed' || r.deliveryHeld!==true ||
    r.audienceId!==MAIN_AUDIENCE || Object.keys(r.interests||{}).length!==1 || r.interests[DEALS_INTEREST]!==true ||
    s?.topic!=='Deals of the Week' || s.emailPermission!==true || s.copy!==DEALS_COPY || s.version!==OPTIN_VERSION ||
    r.id!==digest([entry.id,DEALS_INTEREST,OPTIN_VERSION]) || typeof r.sourcePage!=='string' || !r.sourcePage ||
    r.formId!=='shared-property-enquiry' || typeof r.email!=='string' || r.email!==r.email.trim().toLowerCase() ||
    !OWNERS.has(r.email) || !Number.isFinite(Date.parse(r.requestedAt)))return false;
  return true;
}

// File + parent directory synced before provider invocation. A surviving claim
// after crash is never retried automatically, including on process restart.
async function persist(file,entry) {
  const tmp=file+'.'+randomUUID()+'.tmp';let handle;
  try {
    handle=await fs.open(tmp,'wx',0o600);await handle.writeFile(JSON.stringify(entry));await handle.sync();await handle.close();handle=null;
    await fs.rename(tmp,file);
    const parent=await fs.open(path.dirname(file),'r');try{await parent.sync();}finally{await parent.close();}
  } finally {if(handle)await handle.close();await fs.unlink(tmp).catch(e=>{if(e.code!=='ENOENT')throw e;});}
}

export async function deliverNewsletterRequest({file,authorize,guardedDeliver,readback,now=Date.now}={}) {
  if(typeof file!=='string' || !path.isAbsolute(file))throw Error('Absolute receipt path required');
  // Missing adapters/control verification cannot touch a receipt or a provider.
  if(![authorize,guardedDeliver,readback,now].every(x=>typeof x==='function'))return {state:'disabled'};
  return withReceiptLock(file,async()=>{
    const entry=JSON.parse(await fs.readFile(file,'utf8'));
    if(!validRequest(entry))return {state:'ineligible'};
    const r=entry.newsletterRequest;
    if(r.delivery){
      if(terminal.has(r.delivery.state))return {state:r.delivery.state,replayed:false};
      // Interrupted claim or unknown saved state is ambiguous, never auto-replay.
      r.delivery={...r.delivery,state:'manual_review',reason:'prior_claim_requires_reconciliation'};
      await persist(file,entry);return {state:'manual_review',replayed:false};
    }
    if(Date.parse(r.requestedAt)>now())return {state:'ineligible'};
    const context=Object.freeze({requestId:r.id,receiptId:entry.id,email:r.email,audienceId:MAIN_AUDIENCE,
      interestId:DEALS_INTEREST,topic:r.selection.topic,requestedAt:r.requestedAt,sourcePage:r.sourcePage,
      copy:DEALS_COPY,version:OPTIN_VERSION});
    let permit;
    try {permit=await authorize(context);}catch{return {state:'control_unavailable'};}
    if(permit?.allowed!==true || permit.mode!=='owner_acceptance' || permit.requestId!==r.id ||
      permit.email!==r.email || permit.audienceId!==MAIN_AUDIENCE || permit.interestId!==DEALS_INTEREST ||
      typeof permit.evidenceId!=='string' || !permit.evidenceId || !Number.isFinite(permit.verifiedAt) ||
      permit.verifiedAt>now() || now()-permit.verifiedAt>60000 || !Number.isFinite(permit.expiresAt) ||
      permit.expiresAt>permit.verifiedAt+60000 || permit.expiresAt<=now())return {state:'release_held'};
    r.delivery={state:'claimed',claimId:randomUUID(),claimedAt:now(),controlEvidenceId:permit.evidenceId};
    await persist(file,entry);
    if(permit.expiresAt<=now()){
      r.delivery={...r.delivery,state:'held',reason:'control_permit_expired_before_delivery'};
      await persist(file,entry);return {state:'held',replayed:false};
    }
    // Once the durable claim exists, ANY adapter/readback failure is uncertain.
    // Do not persist raw exceptions, provider bodies or credential-bearing URLs.
    try {
      const result=await guardedDeliver(context);
      if(result?.outcome==='held' && typeof result.evidenceId==='string' && result.evidenceId){
        r.delivery={...r.delivery,state:'held',guardEvidenceId:result.evidenceId};
      } else {
        if(!['pending','subscribed'].includes(result?.outcome) || typeof result.evidenceId!=='string' || !result.evidenceId)
          throw Error('Unverified provider result');
        const verified=await readback(context);
        if(verified?.email!==r.email || verified.audienceId!==MAIN_AUDIENCE || verified.interestId!==DEALS_INTEREST ||
          verified.selected!==true || verified.status!==result.outcome || typeof verified.evidenceId!=='string' ||
          !verified.evidenceId || verified.evidenceId===result.evidenceId)throw Error('Independent readback mismatch');
        r.delivery={...r.delivery,state:verified.status==='pending'?'pending_confirmation':'existing_subscription_verified',
          providerEvidenceId:result.evidenceId,readbackEvidenceId:verified.evidenceId,verifiedAt:now()};
      }
    } catch {r.delivery={...r.delivery,state:'manual_review',reason:'provider_or_readback_uncertain'};}
    // Keep deliveryHeld/requested_not_confirmed and original consent intact.
    // Even verified pending membership is not confirmation/welcome/CRM proof.
    await persist(file,entry);
    return {state:r.delivery.state,replayed:false};
  });
}
