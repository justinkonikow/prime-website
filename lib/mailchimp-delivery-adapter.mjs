import {readFile} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {MAIN_AUDIENCE,DEALS_INTEREST} from './newsletter-request.mjs';
import {deliverNewsletterRequest} from './newsletter-delivery.mjs';

const hash=email=>createHash('md5').update(email).digest('hex');
const proof=()=>`mailchimp-adapter:${randomUUID()}`;
const owners=new Set(['info@primebrokerage.ca','shannongrogan@yahoo.ca','jkonikow@gmail.com']);

// Reuse the existing runtime, including its deployed pause/archive/full-notes
// guard. No copied API credential, new integration, environment mutation or
// replacement suppression implementation. Import the reviewed runtime directly
// in the existing TS backend, or explicitly bundle it for a Node deployment.
export function createMailchimpDeliveryAdapter({runtime,holdsPath,env=process.env,fetcher=(...args)=>fetch(...args)}={}) {
  if(typeof runtime?.addToNewsletter!=='function' || typeof runtime?.configuredSuppressionGuard!=='function' ||
    typeof holdsPath!=='string' || !holdsPath.startsWith('/'))throw Error('Reviewed runtime and absolute hold ledger required');
  const originals=new Map();
  function configuration(c) {
    // Runtime uses process.env: refuse a different env object rather than
    // temporarily mutating shared Farms configuration around an async call.
    if(env!==process.env || !owners.has(c.email) || c.email!==c.email.trim().toLowerCase() ||
      c.audienceId!==MAIN_AUDIENCE || c.interestId!==DEALS_INTEREST || c.topic!=='Deals of the Week' ||
      !c.requestId || !Number.isFinite(Date.parse(c.requestedAt)) ||
      (env.MAILCHIMP_REEL_LIST_ID??env.MAILCHIMP_LIST_ID)!==MAIN_AUDIENCE ||
      env.MAILCHIMP_TOPIC_INTEREST_ID!==DEALS_INTEREST || env.MAILCHIMP_NEWSLETTER_TOPIC!==c.topic)
      throw Error('Newsletter request/runtime configuration mismatch');
    const key=env.MAILCHIMP_API_KEY,dc=key?.split('-').pop();
    if(!key || !/^us\d+$/.test(dc))throw Error('Mailchimp configuration unavailable');
    return {url:`https://${dc}.api.mailchimp.com/3.0/lists/${MAIN_AUDIENCE}/members/${hash(c.email)}`,
      headers:{Authorization:'Basic '+Buffer.from('newsletter:'+key).toString('base64')}};
  }
  async function held(email) {
    const ledger=JSON.parse(await readFile(holdsPath,'utf8'));
    if(ledger.schemaVersion!==1 || !Array.isArray(ledger.holds))throw Error('Hold ledger unavailable');
    const seen=new Set();
    for(const h of ledger.holds){
      if(!/^[a-f0-9]{32}$/.test(h?.memberHash) || typeof h.reason!=='string' || !h.reason || seen.has(h.memberHash))
        throw Error('Hold ledger invalid');
      seen.add(h.memberHash);
    }
    return seen.has(hash(email));
  }
  async function member(c) {
    const {url,headers}=configuration(c);
    const response=await fetcher(url,{headers,signal:AbortSignal.timeout(20000)});
    if(response.status===404)return null;
    if(!response.ok)throw Error('Mailchimp member read unavailable');
    const m=await response.json();
    if(m.id!==hash(c.email) || m.email_address?.trim().toLowerCase()!==c.email ||
      !m.interests || typeof m.interests!=='object' || !Number.isFinite(Date.parse(m.last_changed)))
      throw Error('Mailchimp member identity/state invalid');
    return m;
  }
  const protectedFields=m=>{const copy=structuredClone(m);delete copy.last_changed;
    if(copy.interests)delete copy.interests[DEALS_INTEREST];return copy;};
  return {
    async guardedDeliver(c) {
      configuration(c);
      if(await held(c.email))return {outcome:'held',evidenceId:proof()};
      const baseline=await member(c);
      // A legacy member 404 is NOT proof of a new identity: historical archived
      // main profiles can be hidden and a POST can restore old data/tags. The
      // current runtime guard does not certify complete main-profile history.
      // Do not invoke its creation branch until an authoritative historical
      // absence/collision contract is implemented and accepted separately.
      if(!baseline)return {outcome:'held',evidenceId:proof(),reason:'new_identity_history_not_proven'};
      if(baseline && (baseline.status!=='subscribed' ||
        (baseline.interests[DEALS_INTEREST]!==true && Date.parse(baseline.last_changed)>Date.parse(c.requestedAt))))
        return {outcome:'held',evidenceId:proof()};
      const existingGuard=runtime.configuredSuppressionGuard();
      const guard=async(email,topic)=>{
        if(email!==c.email || topic!==c.topic || await held(email))return {allowed:false,evidenceId:proof()};
        const decision=await existingGuard(email,topic);
        if(!decision.allowed)return decision;
        // Protect changes that arrive during the full all-nine/notes check.
        const fresh=await member(c);
        if(!isDeepStrictEqual(fresh,baseline) || await held(email))return {allowed:false,evidenceId:proof()};
        return decision;
      };
      const outcome=await runtime.addToNewsletter({email:c.email,consent:{topic:c.topic,evidenceId:c.requestId,requestedAt:c.requestedAt}},guard);
      if(outcome===false)return {outcome:'held',evidenceId:proof()};
      if(outcome!==true && outcome!=='pending')throw Error('Unknown Mailchimp outcome');
      originals.set(c.requestId,{email:c.email,baseline});
      return {outcome:outcome==='pending'?'pending':'subscribed',evidenceId:proof()};
    },
    async readback(c) {
      const original=originals.get(c.requestId);
      if(!original || original.email!==c.email)throw Error('Missing matching operation evidence');
      try {
        if(await held(c.email))throw Error('New local hold');
        const after=await member(c);
        if(!after || after.interests[DEALS_INTEREST]!==true)throw Error('Requested interest not verified');
        if(original.baseline){
          if(after.status!=='subscribed' || !isDeepStrictEqual(protectedFields(after),protectedFields(original.baseline)))
            throw Error('Protected subscriber fields changed');
        } else if(after.status!=='pending' || Object.entries(after.interests).some(([id,v])=>id!==DEALS_INTEREST && v!==false))
          throw Error('New pending-only single-topic result not verified');
        return {email:c.email,audienceId:MAIN_AUDIENCE,interestId:DEALS_INTEREST,
          selected:true,status:after.status,evidenceId:proof()};
      } finally {originals.delete(c.requestId);}
    },
  };
}

// Connected entry point for the existing backend host. Authorization is never
// manufactured here: absent/currently unavailable welcome controls stay disabled.
export function connectMailchimpNewsletter({authorize,now,...configuration}={}) {
  const adapter=createMailchimpDeliveryAdapter(configuration);
  return file=>deliverNewsletterRequest({file,authorize,now,...adapter});
}
