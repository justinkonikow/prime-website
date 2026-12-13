import { createHash, randomUUID } from 'node:crypto';
import { createFileRecordStore } from './record-store.mjs';
import { createMailTransport } from './mail-transport.mjs';
import {explicitDealsSelection,attachNewsletterRequest,pendingNewsletterRequest,newsletterReceipt} from './newsletter-request.mjs';
import {withReceiptLock} from './receipt-lock.mjs';
import { classifyAssetClass, resolveSpecialist } from './specialist-routing.mjs';
import { recordLeadEvent } from './lead-events.mjs';
export const INBOX = 'info@primebrokerage.ca';
const text = (v, max=240) => String(v || '').trim().slice(0,max);
const slug = v => text(v,80).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const emailValid = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length<=254;
export function validateLead(raw,{allowPortal=false}={}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid inquiry.');
  const email=text(raw.email,255).toLowerCase();
  let name=text(raw.name,161);
  if (!emailValid(email)) throw Error('Please enter a valid email address.');
  const kinds=['contact','showing','info','walkthrough','seller','recruiting','alert'];
  if(allowPortal)kinds.push('portal');
  const kind=kinds.includes(raw.kind)?raw.kind:'contact';
  if (kind==='alert' && name.length<2) name='PRIME subscriber';
  if (name.length<2 || name.length>160) throw Error('Please enter your name.');
  if (raw.consent!==true) throw Error('Please agree to be contacted about this inquiry.');
  const intents=['buy','sell','rent','invest','recruiting','general'];
  const assets=['residential','commercial','farm','land','recreational'];
  const classes=['residential','luxury','waterfront','farms_land','commercial','new_development','seller'];
  const frequencies=['instant','daily','weekly'];
  const replies=['email','phone','either'];
  const assetClass=classes.includes(raw.assetClass)?raw.assetClass:'';
  const frequency=frequencies.includes(raw.frequency)?raw.frequency:'';
  const replyMethod=replies.includes(raw.replyMethod)?raw.replyMethod:'';
  const preferredTime=text(raw.preferredTime,80);
  return { email,name,phone:text(raw.phone,40),message:text(raw.message,4000),
    subject:text(raw.subject || 'Website inquiry'),kind,
    intent:intents.includes(raw.intent)?raw.intent:'general',asset:assets.includes(raw.asset)?raw.asset:'residential',
    city:text(raw.city,120),listingId:text(raw.listingId,100),listingAddr:text(raw.listingAddr),
    propertyAddress:text(raw.propertyAddress),agentEmail:text(raw.agentEmail,254),
    sourcePage:text(raw.sourcePage || '/',800),consent:true,
    ...(explicitDealsSelection(raw,{accountService:allowPortal})?{newsletterSelection:explicitDealsSelection(raw)}:{}),
    campaign:Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_term','utm_content'].map(k=>[k,text(raw.campaign?.[k],160)]).filter(([,v])=>v)),
    ...(assetClass?{assetClass}:{}),
    ...(frequency?{frequency}:{}),
    ...(replyMethod?{replyMethod}:{}),
    ...(preferredTime?{preferredTime}:{}) };
}
export function routeLead(lead) {
  const intent=lead.kind==='recruiting'?'recruiting':['walkthrough','seller'].includes(lead.kind)?'sell':lead.intent;
  // Owners were verified in PRIME's Lead Flow and active team on 2026-10-09.
  // Geography is captured for triage; no unverified territory ownership is invented.
  // Dedicated replacement source uses an explicitly verified no-action-plan flow.
  // Explicit owners and a prompt task
  // avoid subscribing inquiry-only contacts to the farms marketing plan.
  const source='PRIME Website Replacement';
  const assetClass=classifyAssetClass(lead);
  const recruiting=intent==='recruiting';
  const specialist=recruiting
    ? {name:'Justin Konikow',slug:'justin-konikow',placeholder:false}
    : resolveSpecialist(assetClass, lead.city || '');
  const owner=specialist.name;
  const tags=['PRIME-Web',`PRIME-Web:Intent:${intent}`,`PRIME-Web:Inquiry:${lead.kind}`];
  if(lead.kind!=='portal')tags.push(`PRIME-Web:Asset:${lead.asset}`);
  if (lead.city) tags.push(`PRIME-Web:Area:${slug(lead.city)}`);
  tags.push(`PRIME-Web:Class:${assetClass}`);
  tags.push(`PRIME-Web:Specialist:${specialist.slug}`);
  if (specialist.placeholder) tags.push(`PRIME-Web:Specialist-Pending:${assetClass}`);
  if (lead.sourcePage) {
    const sourceTag = slug(lead.sourcePage);
    if (sourceTag) tags.push(`PRIME-Web:Source:${sourceTag}`);
  }
  if (lead.agentEmail) tags.push('PRIME-Web:Agent-Requested');
  if (intent==='recruiting') tags.push('PRIME-Web:Recruiting');
  if (lead.kind==='portal') tags.push('PRIME-Web:Portal-Verified');
  if (lead.frequency) tags.push(`PRIME-Web:Alert:${lead.frequency}`);
  return {source,owner,intent,tags,assetClass,specialist:specialist.name,placeholder:!!specialist.placeholder};
}
export function leadEvent(lead, {existing,reference,assignedUserId,needsReview=false}={}) {
  const route=routeLead(lead), [firstName,...last]=lead.name.split(/\s+/);
  const event={source:route.source,system:'PRIME Website',
    type:route.intent==='sell'?'Seller Inquiry':lead.listingId?'Property Inquiry':'General Inquiry',
    message:[lead.subject,lead.message,lead.listingAddr || lead.propertyAddress,
      lead.kind==='portal'?'Account service only; property preferences not requested.':`Intent: ${route.intent}; property category: ${lead.asset}; area: ${lead.city || 'not specified'}`,
      route.specialist?`Specialist: ${route.specialist}${route.placeholder?' (backup until a specialist is named)':''}`:'',
      lead.replyMethod?`Preferred reply: ${lead.replyMethod}`:'',
      lead.preferredTime?`Requested time: ${lead.preferredTime}`:'',
      lead.frequency?`Alert frequency: ${lead.frequency}`:'',
      lead.agentEmail?`Requested PRIME agent: ${lead.agentEmail} (request for intake review)`:'',
      lead.kind==='portal' ? `Verified portal account; account-service processing acknowledged. No agent inquiry or marketing subscription requested. Page: ${lead.sourcePage}` : `Consent to contact about this inquiry: yes. ${lead.newsletterSelection?'Optional email request: Deals of the Week only; request recorded, subscription not confirmed.':'Marketing subscription: not requested.'} Page: ${lead.sourcePage}`,
      reference?`Website receipt: ${reference}`:''].filter(Boolean).join('\n'),
    person:{firstName,lastName:last.join(' '),emails:[{value:lead.email}],phones:lead.phone?[{value:lead.phone}]:[],tags:[...route.tags,...(needsReview?['PRIME-Web:Routing-Review']:[])],
      ...(existing?{id:existing.id}:assignedUserId?{assignedUserId}:{assignedTo:route.owner})}};
  if (lead.listingId || lead.propertyAddress) event.property={mlsNumber:lead.listingId,street:lead.listingAddr || lead.propertyAddress,city:lead.city,state:'ON',
    forRent:route.intent==='rent',type:lead.asset,...(lead.listingId?{url:`https://www.primebrokerage.ca/listing/${encodeURIComponent(lead.listingId)}`}:{})};
  if (lead.campaign?.utm_source) event.campaign={source:lead.campaign.utm_source,medium:lead.campaign.utm_medium,campaign:lead.campaign.utm_campaign,term:lead.campaign.utm_term,content:lead.campaign.utm_content};
  return event;
}
export function deliveryConfiguration(env=process.env) {
  const crm=!!env.FUB_API_KEY, email=!!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && emailValid(env.MAIL_FROM || ''));
  return {crm,email,ready:crm&&email,testMode:env.PRIME_TEST_MODE==='1'};
}
export function notification(entry,env) {
  const l=entry.lead,r=routeLead(l), escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const lines=[l.kind==='portal'?'Verified PRIME portal account — account service only':`PRIME website inquiry — ${r.intent}`,`Name: ${l.name}`,`Email: ${l.email}`,`Phone: ${l.phone || 'not provided'}`,
    `Area: ${l.city || 'not specified'}`,`Property category: ${l.kind==='portal'?'not requested':l.asset}`,`Property: ${l.listingAddr || l.propertyAddress || 'not specified'}`,`MLS: ${l.listingId || 'not specified'}`,
    `Subject: ${l.subject}`,`Message: ${l.message || 'not provided'}`,`Requested agent: ${l.agentEmail || 'none'}`,
    `Intake route: ${entry.channels.crm.assignedTo || entry.channels.crm.routeOwner || r.owner}; source: ${r.source}`,`Tags: ${r.tags.join(', ')}`,
    `CRM status: ${entry.channels.crm.done?'accepted':'pending retry / review'}`,
    ...(entry.channels.crm.personId?[`CRM: https://primebrokerage.followupboss.com/2/people/view/${entry.channels.crm.personId}`]:[]),
    `Page: ${l.sourcePage}`,`Campaign: ${JSON.stringify(l.campaign)}`,
    l.kind==='portal'?'Acknowledged: portal account-service processing only; no agent inquiry or marketing subscription.':`Consent: contact about this inquiry. ${entry.newsletterRequest?'Separate optional Deals request recorded; subscription not confirmed.':'No newsletter subscription requested.'}`,`Receipt: ${entry.id}`,
    'Internal notification copy. CRM intake uses the website API; do not forward this copy as a new lead.'];
  return {to:INBOX,from:{name:'PRIME Website',address:env.MAIL_FROM},replyTo:{name:l.name,address:l.email},
    subject:`[PRIME ${l.kind==='portal'?'portal account':'website'}] ${r.intent}: ${l.name.replace(/[\r\n]/g,' ')} — ${entry.id.slice(0,8)}`,
    text:lines.join('\n'),html:(l.kind==='portal'?'<h2>Verified PRIME portal account</h2>':'<h2>New PRIME website inquiry</h2>')+lines.map(line=>`<p>${escape(line)}</p>`).join(''),
    messageId:`<${entry.id}@primebrokerage.ca>`};
}
function mailSender(env) {
  const transport=createMailTransport(env);
  return message=>transport.sendMail(message);
}
async function locked(file,task) {
  return withReceiptLock(file,task);
}
function outboxStore(directory) {
  return createFileRecordStore({ directory });
}
async function readEntry(store, name) {
  const entry=JSON.parse(await store.readText(name));
  if(!entry || typeof entry.id!=='string' || !Number.isFinite(entry.createdAt) || typeof entry.delivered!=='boolean' ||
    !['crm','email','followup'].every(k=>typeof entry.channels?.[k]?.done==='boolean') || (!entry.delivered && !entry.lead))
    throw Error('Invalid saved inquiry record');
  return entry;
}
async function save(store, name, entry) {
  await store.writeAtomic(name, JSON.stringify(entry));
}
async function deliver(store, name, entry,{env,fetcher,sendMail,now,canDeliver}) {
  if(canDeliver){
    const request=fetcher,mail=sendMail||mailSender(env);
    const check=async()=>{if(await canDeliver()!==true)throw Object.assign(Error('Account delivery held'),{manual:true});};
    fetcher=async(...args)=>{await check();return request(...args);};
    sendMail=async(...args)=>{await check();return mail(...args);};
  }
  if(entry.testOnly){Object.values(entry.channels).forEach(c=>c.done=true);entry.delivered=true;await save(store,name,entry);return;}
  const auth={Authorization:'Basic '+Buffer.from(env.FUB_API_KEY+':').toString('base64'),'Content-Type':'application/json'};
  for (const channel of ['crm','email','followup']) {
    const c=entry.channels[channel];
    if(!c || c.done || c.manual || c.nextAttemptAt>now || (channel==='followup' && !entry.channels.crm.done))continue;
    c.attempts++;c.lastAttemptAt=now;
    try {
      if(channel==='crm') {
        let existing;const matches=new Map();
        // Search before assignment: existing contacts retain their owner and source history.
        for (const key of ['email',...(entry.lead.phone?['phone']:[])]) {
          const u=new URL('https://api.followupboss.com/v1/people');u.searchParams.set(key,entry.lead[key]);u.searchParams.set('limit','100');
          const lookup=await fetcher(u.href,{headers:auth,signal:AbortSignal.timeout(15000)});
          if(!lookup.ok)throw Object.assign(Error('CRM lookup failed'),{status:lookup.status});
          const data=await lookup.json();if(!Array.isArray(data.people))throw Error('Invalid CRM lookup response');
          if(data.people.length>1)throw Object.assign(Error('Multiple CRM matches require review'),{manual:true});
          if(data.people[0])matches.set(data.people[0].id,data.people[0]);
        }
        if(matches.size>1)throw Object.assign(Error("Email and phone match different contacts"),{manual:true});
        existing=[...matches.values()][0];
        let assignedUserId,needsReview=false;
        if(!existing) {
          const response=await fetcher('https://api.followupboss.com/v1/users?limit=100',{headers:auth,signal:AbortSignal.timeout(15000)});
          if(!response.ok)throw Object.assign(Error('CRM team lookup failed'),{status:response.status});
          const team=await response.json();if(!Array.isArray(team.users))throw Error('Invalid team lookup response');
          const eligible=team.users.filter(u=>u.status==='Active' && u.pauseLeadDistribution===false);
          const requested=entry.lead.agentEmail && eligible.find(u=>u.email?.toLowerCase()===entry.lead.agentEmail.toLowerCase());
          const primary=eligible.find(u=>u.name===entry.route.owner);
          const fallback=eligible.find(u=>u.name==='Alex Bejenaru') || eligible.find(u=>u.name==='Justin Konikow');
          const owner=requested || primary || fallback;
          if(!owner)throw Object.assign(Error('No eligible intake owner'),{manual:true});
          assignedUserId=owner.id;needsReview=!!(entry.lead.agentEmail && !requested) || (!requested && !primary);
          c.routeOwner=owner.name;
        }
        const res=await fetcher('https://api.followupboss.com/v1/events',{method:'POST',headers:auth,
          body:JSON.stringify(leadEvent(entry.lead,{existing,reference:entry.id,assignedUserId,needsReview})),signal:AbortSignal.timeout(15000)});
        if(![200,201].includes(res.status))throw Object.assign(Error('CRM rejected inquiry'),{status:res.status});
        const person=await res.json();
        if(!Number.isInteger(person.id))throw Error('CRM acceptance missing contact reference');
        c.personId=person.id;c.assignedTo=person.assignedTo || null;c.assignedUserId=person.assignedUserId || null;
      } else if(channel==='followup') {
        const crm=entry.channels.crm;
        if(!crm.assignedUserId && !crm.assignedTo)throw Object.assign(Error('Follow-up owner missing'),{manual:true});
        const name=entry.lead.kind==='portal'?`PRIME portal: account service ${entry.id}`:`PRIME website: follow up ${entry.id}`;
        const url=new URL('https://api.followupboss.com/v1/tasks');url.searchParams.set('personId',crm.personId);url.searchParams.set('name',entry.id);
        const lookup=await fetcher(url.href,{headers:auth,signal:AbortSignal.timeout(15000)});
        if(!lookup.ok)throw Object.assign(Error('Follow-up lookup failed'),{status:lookup.status});
        const data=await lookup.json();if(!Array.isArray(data.tasks))throw Error('Invalid task lookup');
        let task=data.tasks.find(t=>t.name===name);
        if(!task) {
          const res=await fetcher('https://api.followupboss.com/v1/tasks',{method:'POST',headers:auth,
            body:JSON.stringify({personId:crm.personId,...(crm.assignedUserId?{assignedUserId:crm.assignedUserId}:{assignedTo:crm.assignedTo}),
              name,type:'Follow Up',isCompleted:false,dueDateTime:new Date(entry.createdAt+15*60000).toISOString(),remindSecondsBefore:0}),signal:AbortSignal.timeout(15000)});
          if(![200,201].includes(res.status))throw Object.assign(Error('Follow-up task rejected'),{status:res.status});
          task=await res.json();
        }
        if(!Number.isInteger(task.id))throw Error('Follow-up task reference missing');c.taskId=task.id;
      } else {
        const result=await (sendMail || mailSender(env))(notification(entry,env));
        if(!result.accepted?.some(v=>String(typeof v==='object'?v.address:v).toLowerCase()===INBOX))throw Error('Inbox recipient not accepted');
        c.messageId=result.messageId || null;
      }
      c.done=true;c.acceptedAt=now;c.error=null;
    } catch(error) {
      c.status=error.status || null;c.error=channel==='crm'?'CRM delivery needs retry or review':channel==='followup'?'Follow-up task needs retry or review':'Inbox notification needs retry or review';
      c.manual=!!error.manual || (error.status===204) || (error.status>=400 && error.status<500 && error.status!==429);
      c.nextAttemptAt=now+Math.min(3600000,30000*2**Math.min(c.attempts-1,7));
    }
    // Persist each channel so a failed email doesn't resend a confirmed CRM event.
    entry.delivered=Object.values(entry.channels).every(c=>c.done);await save(store,name,entry);
  }
}
const receipt = (e,duplicate=false)=>({status:e.delivered?200:202,body:{ok:true,reference:e.id,testOnly:e.testOnly,duplicate,queued:!e.delivered,newsletter:newsletterReceipt(e)}});
export async function acceptLead(raw,{env=process.env,fetcher=fetch,sendMail,directory=env.LEAD_DIRECTORY || 'data/leads',now=Date.now(),idempotencyKey,canDeliver}={}) {
  if(idempotencyKey!==undefined && (typeof idempotencyKey!=='string' || !/^portal-account:[a-f0-9-]{36}$/.test(idempotencyKey)))throw Error('Invalid internal intake identity');
  const lead=validateLead(raw,{allowPortal:!!idempotencyKey}),config=deliveryConfiguration(env);
  if(!config.testMode && !config.ready)return {status:503,body:{ok:false,error:'Online inquiries are temporarily unavailable. Please call 519 473 9992 or email info@primebrokerage.ca.'}};
  // The optional choice must not create another inquiry, CRM event or inbox copy.
  const {newsletterSelection,...inquiryIdentity}=lead;
  const fingerprint=createHash('sha256').update((config.testMode?'test:':'live:')+(idempotencyKey||JSON.stringify(inquiryIdentity))).digest('hex');
  const store=outboxStore(directory);
  await store.ensure();
  const name=fingerprint+'.json';
  const file=store.file(name);
  return locked(file,async()=>{
    let entry;try{entry=await readEntry(store,name);}catch(error){if(error.code!=='ENOENT')throw error;}
    if(entry && (idempotencyKey || !entry.delivered || now-entry.createdAt<300000)){
      if(newsletterSelection && !entry.newsletterRequest){
        // Older inquiry evidence stays intact when a later duplicate adds a choice.
        const requestEntry={...entry,lead};attachNewsletterRequest(requestEntry,now);
        try{await save(store,name,requestEntry);entry=requestEntry;}
        catch{return {...receipt(entry,true),body:{...receipt(entry,true).body,newsletter:{state:'not_saved'}}};}
      }
      // Portal retries reach this path only after the account worker rechecks
      // current access. Resume unfinished channels without replaying receipts.
      if(idempotencyKey && !entry.delivered && !config.testMode)
        await deliver(store,name,entry,{env,fetcher,sendMail,now,canDeliver});
      return receipt(entry,true);
    }
    // The fingerprint is reused after the five-minute inquiry window. Preserve
    // the previous receipt before replacing it, including any held newsletter
    // request. Otherwise a later unchecked inquiry silently erases that request.
    if(entry){
      const historyName=`history-${entry.id}.json`;
      try{await store.copyExclusive(name,historyName);}
      catch(error){
        if(error.code!=='EEXIST')throw error;
        // Never overwrite a history receipt changed by another writer.
        const current=await store.read(name),previous=await store.read(historyName);
        if(!current.equals(previous))throw Error('Saved inquiry history differs; replacement held');
      }
    }
    entry={id:randomUUID(),createdAt:now,lead,route:routeLead(lead),testOnly:config.testMode,stableIntake:!!idempotencyKey,delivered:false,
      channels:{crm:{done:false,attempts:0},email:{done:false,attempts:0},followup:{done:false,attempts:0}}};
    attachNewsletterRequest(entry,now);
    await save(store,name,entry);
    try { await recordLeadEvent(lead, directory); } catch { /* measurement must not block intake */ }
    await deliver(store,name,entry,{env,fetcher,sendMail,now,canDeliver});return receipt(entry);
  });
}
export async function retryPending({env=process.env,fetcher=fetch,sendMail,directory=env.LEAD_DIRECTORY || 'data/leads',now=Date.now()}={}) {
  const canDeliver=deliveryConfiguration(env).ready && env.PRIME_TEST_MODE!=='1';
  const result={processed:0,corrupt:0};
  const store=outboxStore(directory);
  let files;try{files=await store.list();}catch(e){if(e.code==='ENOENT')return result;throw e;}
  for(const name of files.filter(f=>f.endsWith('.json'))){const file=store.file(name);
    try { await locked(file,async()=>{
      const entry=await readEntry(store,name);
      // Do not silently discard an unresolved affirmative request with an old inquiry.
      if(entry.delivered && !entry.stableIntake && !pendingNewsletterRequest(entry) && now-entry.createdAt>=30*86400000) { await store.remove(name); return; }
      if(entry.delivered && entry.lead && now-entry.createdAt>=300000) { delete entry.lead; delete entry.route; entry.redactedAt=now; await save(store,name,entry); }
      // Account-service work must be retried through the account worker, which
      // checks closure/holds. Generic inquiry recovery has no such authority.
      if(canDeliver && !entry.stableIntake && entry.lead?.kind!=='portal' && !entry.testOnly && !entry.delivered)await deliver(store,name,entry,{env,fetcher,sendMail,now});
    });result.processed++; } catch(error) {
      if(['ERECEIPTBUSY','ERECEIPTLOCKCHANGED'].includes(error.code)){
        result.busy=(result.busy||0)+1;
        // Existing recovery hosts already surface manual work. Do not label an
        // unread, potentially abandoned receipt lock as healthy or corrupted.
        result.manual=(result.manual||0)+1;
      }
      else result.corrupt++;
    }
  }
  return result;
}
export async function queueSummary(directory=process.env.LEAD_DIRECTORY || 'data/leads') {
  const result={pending:0,needsReview:0,corrupt:0};
  const store=outboxStore(directory);
  let files;try{files=await store.list();}catch(e){if(e.code==='ENOENT')return result;throw e;}
  for(const name of files.filter(f=>f.endsWith('.json'))){
    try {const e=await readEntry(store,name);
      if(!e.testOnly && !e.delivered){result.pending++;if(Object.values(e.channels).some(c=>c.manual))result.needsReview++;}
      if(!e.testOnly && pendingNewsletterRequest(e))result.newsletterRequestsPending=(result.newsletterRequestsPending||0)+1;
    } catch { result.pending++;result.needsReview++;result.corrupt++; }
  }
  return result;
}
