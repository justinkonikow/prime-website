import { acceptLead, deliveryConfiguration } from './leads.mjs';

// Only verified account identity/service acknowledgement enters CRM. Never pass
// passwords, sessions, verification tokens, searches, or protected listing data.
export function createPortalIntake({env=process.env,accept=acceptLead}={}) {
  return async ({accountId,name,email,phone,city,asset,sourcePage,marketingConsent,verifiedAt,acknowledgedAt,inquiryId,firstDiscovery,currentInquiry},{canDeliver}={}) => {
    const config=deliveryConfiguration(env);
    if(!config.ready || config.testMode)throw Error('Live account-service delivery is not configured');
    if(!/^[a-f0-9-]{36}$/.test(accountId||'') || !Number.isFinite(verifiedAt) || !Number.isFinite(acknowledgedAt))
      throw Error('Verified account identity and acknowledgement required');
    const area=typeof city==='string'?city:'';
    const named=typeof asset==='string'&&asset?asset:'residential';
    const classes=['residential','luxury','waterfront','farms_land','commercial','new_development','seller'];
    const assetClass=classes.includes(named)?named:(named==='farm'||named==='land'?'farms_land':'residential');
    const leadAsset=assetClass==='farms_land'?'farm':assetClass==='waterfront'?'recreational':['residential','commercial','farm','land','recreational'].includes(assetClass)?assetClass:'residential';
    const page=typeof sourcePage==='string'&&sourcePage?sourcePage:'/account';
    const result=await accept({name,email,phone:phone||'',city:area,consent:true,kind:'portal',intent:'general',asset:leadAsset,assetClass,sourcePage:page,
      ...(inquiryId?{inquiry_id:inquiryId}:{}),
      ...(firstDiscovery?{first_discovery:firstDiscovery}:{}),
      ...(currentInquiry?{current_inquiry:currentInquiry}:{}),
      inquiry_path:'registration',
      subject:'Verified PRIME portal account: account service only',
      message:'Email verified for requested portal access. Account-service processing through PRIME, Follow Up Boss and the PRIME inbox acknowledged. No property inquiry, representation agreement or marketing subscription requested. '+(marketingConsent===true?'Separate CASL consent: market updates requested.':'Marketing consent: not given.')},
      {env,idempotencyKey:'portal-account:'+accountId,...(canDeliver?{canDeliver}:{})});
    return {delivered:result.status===200 && result.body?.testOnly===false && result.body?.queued===false,reference:result.body?.reference};
  };
}
