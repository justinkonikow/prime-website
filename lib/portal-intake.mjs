import { acceptLead, deliveryConfiguration } from './leads.mjs';

// Only verified account identity/service acknowledgement enters CRM. Never pass
// passwords, sessions, verification tokens, searches, or protected listing data.
export function createPortalIntake({env=process.env,accept=acceptLead}={}) {
  return async ({accountId,name,email,verifiedAt,acknowledgedAt},{canDeliver}={}) => {
    const config=deliveryConfiguration(env);
    if(!config.ready || config.testMode)throw Error('Live account-service delivery is not configured');
    if(!/^[a-f0-9-]{36}$/.test(accountId||'') || !Number.isFinite(verifiedAt) || !Number.isFinite(acknowledgedAt))
      throw Error('Verified account identity and acknowledgement required');
    const result=await accept({name,email,consent:true,kind:'portal',intent:'general',asset:'residential',sourcePage:'/account',
      subject:'Verified PRIME portal account — account service only',
      message:'Email verified for requested portal access. Account-service processing through PRIME, Follow Up Boss and the PRIME inbox acknowledged. No property inquiry, representation agreement or marketing subscription requested.'},
      {env,idempotencyKey:'portal-account:'+accountId,...(canDeliver?{canDeliver}:{})});
    return {delivered:result.status===200 && result.body?.testOnly===false && result.body?.queued===false,reference:result.body?.reference};
  };
}
