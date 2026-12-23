import { createHash, randomUUID } from 'node:crypto';
import { createFileRecordStore } from './record-store.mjs';
import { createMailTransport } from './mail-transport.mjs';
import {explicitDealsSelection,attachNewsletterRequest,pendingNewsletterRequest,newsletterReceipt} from './newsletter-request.mjs';
import {withReceiptLock} from './receipt-lock.mjs';
import { classifyAssetClass } from './specialist-routing.mjs';
import { recordLeadEvent } from './lead-events.mjs';
import { homeValueSubject, timelineByValue, timelineLabel } from './seller-copy.mjs';
import { visitorMessage } from './visitor-mail.mjs';
import { titleCaseAddress } from './address-case.mjs';
import { phoneLooksValid, PHONE_INVALID_MESSAGE } from './phone.mjs';
import { campaignFromAttribution, inquiryPathFrom, sanitizeCurrentInquiry, sanitizeFirstDiscovery, validInquiryId } from './attribution.mjs';
export const INBOX = 'info@primebrokerage.ca';
const text = (v, max=240) => String(v || '').trim().slice(0,max);
const slug = v => text(v,80).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const PREFERENCES = { as_they_come: 'As they come up', weekly_summary: 'Weekly summary', call_me: 'Just call me', instant: 'As they come up', daily: 'Weekly summary', weekly: 'Weekly summary' };
const PREFERENCE_VALUES = { instant: 'as_they_come', daily: 'weekly_summary', weekly: 'weekly_summary', as_they_come: 'as_they_come', weekly_summary: 'weekly_summary', call_me: 'call_me' };
export function preferenceLabel(value) {
  return PREFERENCES[value] || '';
}
function watchPreference(value) {
  return PREFERENCE_VALUES[value] || '';
}
function amount(value, max=12) {
  return text(value, max).replace(/[^0-9.]/g, '').slice(0, max);
}
const emailValid = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length<=254;
export { validInquiryId };
export function crmDelivery(entry) {
  const crm = entry?.channels?.crm || {};
  const status = entry?.testOnly ? 'skipped_test' : crm.done ? 'delivered' : (crm.error || crm.manual) ? 'failed' : 'pending_retry';
  return {
    crm_status: status,
    crm_receipt_id: crm.personId || null,
    crm_error: crm.error || null,
    crm_attempts: crm.attempts || 0,
    last_attempt_at: crm.lastAttemptAt || null,
    contact_status: entry?.contactStatus || null,
  };
}
export function validateLead(raw,{allowPortal=false}={}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid inquiry.');
  const email=text(raw.email,255).toLowerCase();
  let name=text(raw.name,161);
  if (!emailValid(email)) throw Error('Please enter a valid email address.');
  const kinds=['contact','showing','info','walkthrough','seller','recruiting','alert','market'];
  if(allowPortal)kinds.push('portal');
  const kind=kinds.includes(raw.kind)?raw.kind:'contact';
  if (kind==='alert' && name.length<2) name='PRIME subscriber';
  if (name.length<2 || name.length>160) throw Error('Please enter your name.');
  if (raw.consent!==true) throw Error('Please agree to be contacted about this inquiry.');
  const phone=text(raw.phone,40);
  if (phone && !phoneLooksValid(phone)) throw Error(PHONE_INVALID_MESSAGE);
  const intents=['buy','sell','both','rent','invest','recruiting','general'];
  const assets=['residential','commercial','farm','land','recreational'];
  const classes=['residential','luxury','waterfront','farms_land','commercial','new_development','seller'];
  const replies=['email','phone','either'];
  const assetClass=classes.includes(raw.assetClass)?raw.assetClass:'';
  const frequency=watchPreference(raw.frequency);
  const replyMethod=replies.includes(raw.replyMethod)?raw.replyMethod:'';
  const preferredTime=text(raw.preferredTime,80);
  const inquiryId=validInquiryId(raw.inquiry_id || raw.inquiryId);
  const firstDiscovery=sanitizeFirstDiscovery(raw.first_discovery || raw.firstDiscovery);
  const sourcePage=text(raw.sourcePage || '/',800);
  const currentInquiry=sanitizeCurrentInquiry(raw.current_inquiry || raw.currentInquiry || {}, {
    kind, intent:intents.includes(raw.intent)?raw.intent:'general', asset:assets.includes(raw.asset)?raw.asset:'residential',
    assetClass, city:text(raw.city,120), listingId:text(raw.listingId,100), sourcePage, inquiry_path:raw.inquiry_path,
  });
  const campaign=Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_term','utm_content'].map(k=>[k,text(raw.campaign?.[k],160)]).filter(([,v])=>v));
  const mergedCampaign=Object.keys(campaign).length?campaign:campaignFromAttribution(firstDiscovery, currentInquiry);
  return { email,name,phone,message:text(raw.message,4000),
    subject:text(raw.subject || 'Website inquiry'),kind,
    intent:intents.includes(raw.intent)?raw.intent:'general',asset:assets.includes(raw.asset)?raw.asset:'residential',
    city:text(raw.city,120),listingId:text(raw.listingId,100),listingAddr:text(raw.listingAddr),
    propertyAddress:text(raw.propertyAddress),agentEmail:text(raw.agentEmail,254),
    sourcePage,consent:true,
    ...(inquiryId?{inquiryId}:{}),
    ...(firstDiscovery?{firstDiscovery}:{}),
    currentInquiry,
    inquiryPath:currentInquiry.inquiry_path || inquiryPathFrom({kind,intent:raw.intent}, sourcePage),
    ...(explicitDealsSelection(raw,{accountService:allowPortal})?{newsletterSelection:explicitDealsSelection(raw)}:{}),
    campaign:mergedCampaign,
    ...(assetClass?{assetClass}:{}),
    ...(frequency?{frequency}:{}),
    ...(amount(raw.minPrice)?{minPrice:amount(raw.minPrice)}:{}),
    ...(amount(raw.maxPrice)?{maxPrice:amount(raw.maxPrice)}:{}),
    ...(amount(raw.beds,2)?{beds:amount(raw.beds,2)}:{}),
    ...(amount(raw.acreage,8)?{acreage:amount(raw.acreage,8)}:{}),
    ...(replyMethod?{replyMethod}:{}),
    ...(preferredTime?{preferredTime}:{}),
    ...(timelineByValue(raw.timeline)?{timeline:raw.timeline}:{}) };
}
export function routeLead(lead) {
  const intent=lead.kind==='recruiting'?'recruiting':['walkthrough','seller'].includes(lead.kind)?'sell':lead.intent;
  // Website leads stay with PRIME intake. Class, area, source, and request type
  // are labels for triage. This function does not choose an agent.
  const source='PRIME Website Replacement';
  const assetClass=classifyAssetClass(lead);
  const tags=['PRIME-Web',`PRIME-Web:Intent:${intent}`,`PRIME-Web:Inquiry:${lead.kind}`];
  if(lead.kind!=='portal')tags.push(`PRIME-Web:Asset:${lead.asset}`);
  if (lead.city) tags.push(`PRIME-Web:Area:${slug(lead.city)}`);
  tags.push(`PRIME-Web:Class:${assetClass}`);
  if (lead.sourcePage) {
    const sourceTag = slug(lead.sourcePage);
    if (sourceTag) tags.push(`PRIME-Web:Source:${sourceTag}`);
  }
  if (lead.agentEmail) tags.push('PRIME-Web:Agent-Requested');
  if (intent==='recruiting') tags.push('PRIME-Web:Recruiting');
  if (lead.kind==='portal') {
    tags.push('PRIME-Web:Portal-Verified', 'Website account');
    if (lead.city) tags.push(lead.city);
    if (lead.asset) tags.push(lead.asset);
    if (lead.assetClass) tags.push(lead.assetClass);
    if (lead.sourcePage) tags.push(lead.sourcePage);
  }
  if (lead.inquiryPath) tags.push(`PRIME-Web:Path:${slug(lead.inquiryPath)}`);
  if (lead.currentInquiry?.territory) tags.push(`PRIME-Web:Territory:${slug(lead.currentInquiry.territory)}`);
  if (lead.frequency) tags.push(`PRIME-Web:Watch:${slug(preferenceLabel(lead.frequency))}`);
  if (lead.minPrice || lead.maxPrice) tags.push(`PRIME-Web:Price:${slug((lead.minPrice || 'any') + '-' + (lead.maxPrice || 'any'))}`);
  if (lead.beds) tags.push(`PRIME-Web:Beds:${lead.beds}`);
  if (lead.acreage) tags.push(`PRIME-Web:Acreage:${slug(lead.acreage)}`);
  const timeline = timelineByValue(lead.timeline);
  if (timeline) {
    tags.push(timeline.tag);
    tags.push(timeline.timelineTag);
  }
  return {source,intent,tags,assetClass,intake:INBOX};
}
function attributionLines(lead, {contactStatus, reference}={}) {
  const first=lead.firstDiscovery, current=lead.currentInquiry;
  const pack=(label, value)=>value&&typeof value==='object'?`${label}: ${Object.entries(value).filter(([,v])=>v).map(([k,v])=>k+'='+v).join('; ')}`:'';
  return [
    reference?`Inquiry ID: ${reference}`:'',
    contactStatus?`Contact status: ${contactStatus}`:'',
    lead.inquiryPath?`Inquiry path: ${lead.inquiryPath}`:'',
    lead.routingReviewIds?.length?`Routing review: matched Follow Up Boss contacts ${lead.routingReviewIds.join(', ')}`:'',
    current?.property_ref?`Property ref: ${current.property_ref}`:'',
    current?.asset_class?`Inquiry asset class: ${current.asset_class}`:'',
    current?.territory?`Territory: ${current.territory}`:'',
    pack('First discovery', first),
    pack('Current inquiry', current),
  ].filter(Boolean);
}
export function leadEvent(lead, {existing,reference,assignedUserId,needsReview=false,contactStatus}={}) {
  const route=routeLead(lead), [firstName,...last]=lead.name.split(/\s+/);
  const status=contactStatus || (existing?'returning':'new');
  const event={source:route.source,system:'PRIME Website',
    type:route.intent==='sell'?'Seller Inquiry':lead.listingId?'Property Inquiry':'General Inquiry',
    message:[lead.subject,lead.message,titleCaseAddress(lead.listingAddr || lead.propertyAddress || '') || lead.listingAddr || lead.propertyAddress,
      lead.kind==='portal'?'Account service only; property preferences not requested.':`Intent: ${route.intent}; property category: ${lead.asset}; area: ${lead.city || 'not specified'}`,
      `Asset class: ${route.assetClass}`,
      `Request type: ${lead.kind}`,
      `Source page: ${lead.sourcePage || '/'}`,
      ...attributionLines(lead,{contactStatus:status,reference}),
      lead.listingId?`Property reference: https://www.primebrokerage.ca/listings/${encodeURIComponent(lead.listingId)}/`:'',
      lead.replyMethod?`Preferred reply: ${lead.replyMethod}`:'',
      lead.preferredTime?`Requested time: ${lead.preferredTime}`:'',
      lead.timeline?`Timeline: ${timelineLabel(lead.timeline)}`:'',
      lead.frequency?`Preference: ${preferenceLabel(lead.frequency)}`:'',
      (lead.minPrice || lead.maxPrice)?`Price range: ${lead.minPrice || 'any'} to ${lead.maxPrice || 'any'}`:'',
      lead.beds?`Bedrooms: ${lead.beds}`:'',
      lead.acreage?`Acreage: ${lead.acreage}`:'',
      lead.agentEmail?`Requested PRIME agent: ${lead.agentEmail} (label for intake; not assigned)`:'',
      lead.kind==='portal' ? `Verified portal account; account-service processing acknowledged. No agent inquiry or marketing subscription requested. Page: ${lead.sourcePage}` : `Consent to contact about this inquiry: yes. ${lead.newsletterSelection?'Optional email request: Deals of the Week only; request recorded, subscription not confirmed.':'Marketing subscription: not requested.'} Page: ${lead.sourcePage}`,
      reference?`Website receipt: ${reference}`:''].filter(Boolean).join('\n'),
    person:{firstName,lastName:last.join(' '),emails:[{value:lead.email}],phones:lead.phone?[{value:lead.phone}]:[],tags:[...route.tags,`PRIME-Web:Contact:${status}`,...(needsReview?['PRIME-Web:Routing-Review']:[])],
      ...(existing?{id:existing.id}:{}),
      // Existing contacts keep the owner Follow Up Boss already assigned. The website does not pick an agent.
      ...(!existing && assignedUserId?{assignedUserId}:{})}};
  if (lead.listingId || lead.propertyAddress) event.property={mlsNumber:lead.listingId,street:titleCaseAddress(lead.listingAddr || lead.propertyAddress) || lead.listingAddr || lead.propertyAddress,city:lead.city,state:'ON',
    forRent:route.intent==='rent',type:lead.asset,...(lead.listingId?{url:`https://www.primebrokerage.ca/listings/${encodeURIComponent(lead.listingId)}/`}:{})};
  if (lead.campaign?.utm_source) event.campaign={source:lead.campaign.utm_source,medium:lead.campaign.utm_medium,campaign:lead.campaign.utm_campaign,term:lead.campaign.utm_term,content:lead.campaign.utm_content};
  return event;
}
export function deliveryConfiguration(env=process.env) {
  const crm=!!env.FUB_API_KEY, email=!!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && emailValid(env.MAIL_FROM || ''));
  return {crm,email,ready:crm&&email,testMode:env.PRIME_TEST_MODE==='1'};
}
export function notification(entry,env) {
  const l=entry.lead,r=routeLead(l), escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const lines=[l.kind==='portal'?'Verified PRIME portal account: account service only':`PRIME website inquiry: ${r.intent}`,`Name: ${l.name}`,`Email: ${l.email}`,`Phone: ${l.phone || 'not provided'}`,
    `Area: ${l.city || 'not specified'}`,`Property category: ${l.kind==='portal'?'not requested':l.asset}`,`Asset class: ${r.assetClass}`,
    `Preference: ${preferenceLabel(l.frequency) || 'not specified'}`,
    `Price range: ${(l.minPrice || l.maxPrice) ? (l.minPrice || 'any') + ' to ' + (l.maxPrice || 'any') : 'not specified'}`,
    `Bedrooms: ${l.beds || 'not specified'}`,`Acreage: ${l.acreage || 'not specified'}`,
    `Property: ${titleCaseAddress(l.listingAddr || l.propertyAddress || '') || 'not specified'}`,`MLS: ${l.listingId || 'not specified'}`,
    `Timeline: ${timelineLabel(l.timeline) || 'not specified'}`,`Preferred call time: ${l.preferredTime || 'not requested'}`,
    `Subject: ${l.subject}`,`Message: ${l.message || 'not provided'}`,`Requested agent: ${l.agentEmail || 'none'}`,
    `Intake: ${INBOX}; source: ${r.source}`,`Tags: ${r.tags.join(', ')}`,
    `CRM status: ${entry.channels.crm.done?'accepted':'pending retry / review'}`,
    ...(entry.channels.crm.personId?[`CRM: https://primebrokerage.followupboss.com/2/people/view/${entry.channels.crm.personId}`]:[]),
    `Page: ${l.sourcePage}`,`Campaign: ${JSON.stringify(l.campaign)}`,
    `Inquiry ID: ${entry.inquiryId || entry.id}`,`Contact status: ${entry.contactStatus || 'pending lookup'}`,
    `CRM delivery: ${crmDelivery(entry).crm_status}`,
    ...(crmDelivery(entry).crm_receipt_id?[`CRM receipt: ${crmDelivery(entry).crm_receipt_id}`]:[]),
    ...(crmDelivery(entry).crm_error?[`CRM error: ${crmDelivery(entry).crm_error}`]:[]),
    l.kind==='portal'?'Acknowledged: portal account-service processing only; no agent inquiry or marketing subscription.':`Consent: contact about this inquiry. ${entry.newsletterRequest?'Separate optional Deals request recorded; subscription not confirmed.':'No newsletter subscription requested.'}`,`Receipt: ${entry.id}`,
    'Internal notification copy. CRM intake uses the website API; do not forward this copy as a new lead.'];
  const valueSubject = homeValueSubject(l);
  const crmFailed = !entry.testOnly && entry.channels?.crm && !entry.channels.crm.done;
  const baseSubject = valueSubject || `[PRIME ${l.kind==='portal'?'portal account':'website'}] ${r.intent}: ${l.name.replace(/[\r\n]/g,' ')}, ${entry.id.slice(0,8)}`;
  return {to:INBOX,from:{name:'PRIME Website',address:env.MAIL_FROM},replyTo:{name:l.name,address:l.email},
    subject:(crmFailed ? '[ACTION REQUIRED - CRM SYNC FAILED] ' : '') + baseSubject,
    text:lines.join('\n'),html:(l.kind==='portal'?'<h2>Verified PRIME portal account</h2>':'<h2>New PRIME website inquiry</h2>')+lines.map(line=>`<p>${escape(line)}</p>`).join(''),
    messageId:`<${entry.id}@primebrokerage.ca>`};
}
function mailSender(env) {
  const transport=createMailTransport(env);
  return message=>transport.sendMail(message);
}
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
function transientCrmFailure(error) {
  if (!error) return false;
  if (error.manual) return false;
  const status = error.status;
  if (status === 204) return false;
  if (status === 429 || status >= 500) return true;
  if (status) return false;
  return true;
}
async function fetchCrm(fetcher, url, options, pause = sleep) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetcher(url, { ...options, signal: options?.signal || AbortSignal.timeout(15000) });
      if (response.ok) return response;
      const error = Object.assign(Error('CRM request failed'), { status: response.status, response });
      if (!transientCrmFailure(error) || attempt === 2) return response;
      lastError = error;
    } catch (error) {
      lastError = error;
      if (!transientCrmFailure(error) || attempt === 2) throw error;
    }
    await pause(120 * (attempt + 1));
  }
  if (lastError?.response) return lastError.response;
  throw lastError || Error('CRM request failed');
}
export function resolveCrmMatch(emailPeople, phonePeople) {
  const emails = Array.isArray(emailPeople) ? emailPeople.filter(person => Number.isInteger(person?.id)) : [];
  const phones = Array.isArray(phonePeople) ? phonePeople.filter(person => Number.isInteger(person?.id)) : [];
  if (emails.length === 1) {
    return { existing: emails[0], needsReview: false, reviewIds: [] };
  }
  if (emails.length === 0 && phones.length === 1) {
    return { existing: phones[0], needsReview: false, reviewIds: [] };
  }
  if (emails.length === 0 && phones.length === 0) {
    return { existing: undefined, needsReview: false, reviewIds: [] };
  }
  const reviewIds = [...new Set([...emails, ...phones].map(person => person.id))];
  return { existing: undefined, needsReview: true, reviewIds };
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
async function deliver(store, name, entry,{env,fetcher,sendMail,now,canDeliver,pause}) {
  if(canDeliver){
    const request=fetcher,mail=sendMail||mailSender(env);
    const check=async()=>{if(await canDeliver()!==true)throw Object.assign(Error('Account delivery held'),{manual:true});};
    fetcher=async(...args)=>{await check();return request(...args);};
    sendMail=async(...args)=>{await check();return mail(...args);};
  }
  if(entry.testOnly){Object.values(entry.channels).forEach(c=>c.done=true);entry.delivered=true;await save(store,name,entry);return;}
  const auth={Authorization:'Basic '+Buffer.from(env.FUB_API_KEY+':').toString('base64'),'Content-Type':'application/json'};
  const crmRequest=(url, options)=>fetchCrm(fetcher, url, options, pause || sleep);
  for (const channel of ['crm','email','followup']) {
    const c=entry.channels[channel];
    if(!c || c.done || c.manual || c.nextAttemptAt>now || (channel==='followup' && !entry.channels.crm.done))continue;
    c.attempts++;c.lastAttemptAt=now;
    try {
      if(channel==='crm') {
        // Search before assignment: existing contacts retain their owner and source history.
        // A unique email match wins even when the phone number matches several contacts.
        const emailLookup=new URL('https://api.followupboss.com/v1/people');emailLookup.searchParams.set('email',entry.lead.email);emailLookup.searchParams.set('limit','100');
        const emailResponse=await crmRequest(emailLookup.href,{headers:auth});
        if(!emailResponse.ok)throw Object.assign(Error('CRM lookup failed'),{status:emailResponse.status});
        const emailData=await emailResponse.json();if(!Array.isArray(emailData.people))throw Error('Invalid CRM lookup response');
        let phonePeople=[];
        if(entry.lead.phone){
          const phoneLookup=new URL('https://api.followupboss.com/v1/people');phoneLookup.searchParams.set('phone',entry.lead.phone);phoneLookup.searchParams.set('limit','100');
          const phoneResponse=await crmRequest(phoneLookup.href,{headers:auth});
          if(!phoneResponse.ok)throw Object.assign(Error('CRM lookup failed'),{status:phoneResponse.status});
          const phoneData=await phoneResponse.json();if(!Array.isArray(phoneData.people))throw Error('Invalid CRM lookup response');
          phonePeople=phoneData.people;
        }
        const resolved=resolveCrmMatch(emailData.people, phonePeople);
        const existing=resolved.existing;
        entry.contactStatus=resolved.needsReview?'review':existing?'returning':'new';
        entry.lead.routingReviewIds=resolved.reviewIds;
        if(existing)entry.preservedOwner={assignedTo:existing.assignedTo || null,assignedUserId:existing.assignedUserId || null};
        // New contacts are left for Follow Up Boss intake. The site does not choose an agent.
        // Existing contacts keep their assigned owner: the event attaches by person id only.
        // Ambiguous matches still post the event, tagged for team review, so the lead is not dropped.
        const res=await crmRequest('https://api.followupboss.com/v1/events',{method:'POST',headers:auth,
          body:JSON.stringify(leadEvent(entry.lead,{existing,reference:entry.id,contactStatus:entry.contactStatus,needsReview:resolved.needsReview}))});
        if(![200,201].includes(res.status))throw Object.assign(Error('CRM rejected inquiry'),{status:res.status});
        const person=await res.json();
        if(!Number.isInteger(person.id))throw Error('CRM acceptance missing contact reference');
        c.personId=person.id;
        if(entry.contactStatus==='returning' && (entry.preservedOwner?.assignedTo || entry.preservedOwner?.assignedUserId)){
          c.assignedTo=entry.preservedOwner.assignedTo;
          c.assignedUserId=entry.preservedOwner.assignedUserId;
        } else {
          c.assignedTo=person.assignedTo || null;c.assignedUserId=person.assignedUserId || null;
        }
      } else if(channel==='followup') {
        const crm=entry.channels.crm;
        // When the CRM leaves the contact unassigned, intake still has the email and the event.
        if(!crm.assignedUserId && !crm.assignedTo){c.unassigned=true;}
        else {
        const name=entry.lead.kind==='portal'?`PRIME portal: account service ${entry.id}`:`PRIME website: follow up ${entry.id}`;
        const url=new URL('https://api.followupboss.com/v1/tasks');url.searchParams.set('personId',crm.personId);url.searchParams.set('name',entry.id);
        const lookup=await crmRequest(url.href,{headers:auth});
        if(!lookup.ok)throw Object.assign(Error('Follow-up lookup failed'),{status:lookup.status});
        const data=await lookup.json();if(!Array.isArray(data.tasks))throw Error('Invalid task lookup');
        let task=data.tasks.find(t=>t.name===name);
        if(!task) {
          const res=await crmRequest('https://api.followupboss.com/v1/tasks',{method:'POST',headers:auth,
            body:JSON.stringify({personId:crm.personId,...(crm.assignedUserId?{assignedUserId:crm.assignedUserId}:{assignedTo:crm.assignedTo}),
              name,type:'Follow Up',isCompleted:false,dueDateTime:new Date(entry.createdAt+15*60000).toISOString(),remindSecondsBefore:0}),signal:AbortSignal.timeout(15000)});
          if(![200,201].includes(res.status))throw Object.assign(Error('Follow-up task rejected'),{status:res.status});
          task=await res.json();
        }
        if(!Number.isInteger(task.id))throw Error('Follow-up task reference missing');c.taskId=task.id;
        }
      } else {
        const accepted = result => (result?.accepted || []).some(v => String(typeof v === 'object' ? v.address : v).toLowerCase() === INBOX);
        if (!c.inboxDone) {
          const result = await (sendMail || mailSender(env))(notification(entry, env));
          if (!accepted(result)) throw Error('Inbox recipient not accepted');
          c.messageId = result.messageId || null;
          c.inboxDone = true;
        }
        const visitor = visitorMessage(entry.lead, env);
        if (visitor && !c.visitorDone) {
          const result = await (sendMail || mailSender(env))(visitor);
          const to = String(visitor.to || '').toLowerCase();
          const visitorAccepted = (result?.accepted || []).some(v => String(typeof v === 'object' ? v.address : v).toLowerCase() === to);
          if (!visitorAccepted) throw Error('Visitor recipient not accepted');
          c.visitorMessageId = result.messageId || null;
          c.visitorDone = true;
        }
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
const receipt = (e,duplicate=false)=>({status:e.delivered?200:202,body:{ok:true,reference:e.id,inquiry_id:e.inquiryId || e.id,testOnly:e.testOnly,duplicate,queued:!e.delivered,newsletter:newsletterReceipt(e),first_discovery:e.firstDiscovery || e.lead?.firstDiscovery || null,current_inquiry:e.currentInquiry || e.lead?.currentInquiry || null,...crmDelivery(e)}});
export async function acceptLead(raw,{env=process.env,fetcher=fetch,sendMail,directory=env.LEAD_DIRECTORY || 'data/leads',now=Date.now(),idempotencyKey,canDeliver,pause}={}) {
  if(idempotencyKey!==undefined && (typeof idempotencyKey!=='string' || !/^portal-account:[a-f0-9-]{36}$/.test(idempotencyKey)))throw Error('Invalid internal intake identity');
  const lead=validateLead(raw,{allowPortal:!!idempotencyKey}),config=deliveryConfiguration(env);
  if(!config.testMode && !config.ready)return {status:503,body:{ok:false,error:'Online inquiries are temporarily unavailable. Please call 519-473-9992 or email info@primebrokerage.ca.'}};
  // The optional choice must not create another inquiry, CRM event or inbox copy.
  const {newsletterSelection,...inquiryIdentity}=lead;
  const stableKey=idempotencyKey || (lead.inquiryId ? 'inquiry:'+lead.inquiryId : '');
  const fingerprint=createHash('sha256').update((config.testMode?'test:':'live:')+(stableKey||JSON.stringify(inquiryIdentity))).digest('hex');
  const store=outboxStore(directory);
  await store.ensure();
  const name=fingerprint+'.json';
  const file=store.file(name);
  return locked(file,async()=>{
    let entry;try{entry=await readEntry(store,name);}catch(error){if(error.code!=='ENOENT')throw error;}
    if(entry && (idempotencyKey || lead.inquiryId || !entry.delivered || now-entry.createdAt<300000)){
      if(newsletterSelection && !entry.newsletterRequest){
        // Older inquiry evidence stays intact when a later duplicate adds a choice.
        const requestEntry={...entry,lead};attachNewsletterRequest(requestEntry,now);
        try{await save(store,name,requestEntry);entry=requestEntry;}
        catch{return {...receipt(entry,true),body:{...receipt(entry,true).body,newsletter:{state:'not_saved'}}};}
      }
      // Portal retries reach this path only after the account worker rechecks
      // current access. Resume unfinished channels without replaying receipts.
      if((idempotencyKey || lead.inquiryId) && !entry.delivered && !config.testMode)
        await deliver(store,name,entry,{env,fetcher,sendMail,now,canDeliver,pause});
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
    const inquiryId=lead.inquiryId || randomUUID();
    lead.inquiryId=inquiryId;
    entry={id:inquiryId,inquiryId,createdAt:now,lead,route:routeLead(lead),testOnly:config.testMode,stableIntake:!!idempotencyKey,delivered:false,
      firstDiscovery:lead.firstDiscovery || null,currentInquiry:lead.currentInquiry || null,contactStatus:null,preservedOwner:null,
      channels:{crm:{done:false,attempts:0},email:{done:false,attempts:0},followup:{done:false,attempts:0}}};
    attachNewsletterRequest(entry,now);
    await save(store,name,entry);
    try { await recordLeadEvent(lead, directory); } catch { /* measurement must not block intake */ }
    await deliver(store,name,entry,{env,fetcher,sendMail,now,canDeliver,pause});return receipt(entry);
  });
}
export async function updateCallTime(raw,{env=process.env,fetcher=fetch,sendMail,directory=env.LEAD_DIRECTORY || 'data/leads',now=Date.now(),pause}={}) {
  const inquiryId=validInquiryId(raw?.inquiry_id || raw?.inquiryId);
  if(!inquiryId)throw Error('Please start from your original valuation request.');
  const preferredTime=text(raw?.preferredTime,80);
  if(!preferredTime)throw Error('Please choose a call time.');
  const email=text(raw?.email,255).toLowerCase();
  if(!emailValid(email))throw Error('Please enter a valid email address.');
  if(raw?.consent!==true)throw Error('Please agree to be contacted about this inquiry.');
  const config=deliveryConfiguration(env);
  if(!config.testMode && !config.ready)return {status:503,body:{ok:false,error:'Online inquiries are temporarily unavailable. Please call 519-473-9992 or email info@primebrokerage.ca.'}};
  const store=outboxStore(directory);
  await store.ensure();
  let found=null;
  let files=[];
  try{files=await store.list();}catch(error){if(error.code!=='ENOENT')throw error;}
  for(const name of files.filter(file=>file.endsWith('.json') && !file.startsWith('history-'))){
    try{
      const entry=await readEntry(store,name);
      if((entry.inquiryId || entry.id)===inquiryId){found={name,entry};break;}
    }catch{ /* skip unreadable receipts while locating the original inquiry */ }
  }
  if(!found?.entry?.lead)return {status:404,body:{ok:false,error:'We could not find that valuation request. Please call 519-473-9992 or email info@primebrokerage.ca.'}};
  if(found.entry.lead.email!==email)return {status:403,body:{ok:false,error:'That call time could not be matched to the original request.'}};
  const file=store.file(found.name);
  return locked(file,async()=>{
    const entry=await readEntry(store,found.name);
    if(!entry.lead)return {status:404,body:{ok:false,error:'We could not find that valuation request. Please call 519-473-9992 or email info@primebrokerage.ca.'}};
    if(entry.lead.email!==email)return {status:403,body:{ok:false,error:'That call time could not be matched to the original request.'}};
    entry.callTimeUpdate=entry.callTimeUpdate || {done:false,crmDone:false,inboxDone:false,attempts:0};
    if(entry.lead.preferredTime===preferredTime && entry.callTimeUpdate.inboxDone){
      return {status:200,body:{ok:true,inquiry_id:inquiryId,reference:entry.id,updated:true,duplicate:true,visitorEmail:false,...crmDelivery(entry)}};
    }
    entry.lead.preferredTime=preferredTime;
    entry.callTimeUpdate.attempts++;
    if(entry.testOnly || config.testMode){
      entry.callTimeUpdate.done=true;entry.callTimeUpdate.crmDone=true;entry.callTimeUpdate.inboxDone=true;
      await save(store,found.name,entry);
      return {status:200,body:{ok:true,inquiry_id:inquiryId,reference:entry.id,updated:true,testOnly:true,visitorEmail:false}};
    }
    let crmError=null;
    const personId=entry.channels.crm.personId;
    if(personId && !entry.callTimeUpdate.crmDone){
      try{
        const auth={Authorization:'Basic '+Buffer.from(env.FUB_API_KEY+':').toString('base64'),'Content-Type':'application/json'};
        const note=await fetchCrm(fetcher,'https://api.followupboss.com/v1/notes',{method:'POST',headers:auth,body:JSON.stringify({
          personId,subject:'Preferred call time',isHtml:false,
          body:'Preferred call time: '+preferredTime+'\nWebsite inquiry: '+inquiryId+'\nThis updates the original valuation request. It is not a new lead.',
        })},pause || sleep);
        if(![200,201].includes(note.status))throw Object.assign(Error('CRM note rejected'),{status:note.status});
        entry.callTimeUpdate.crmDone=true;
      }catch{
        crmError='CRM delivery needs retry or review';
      }
    } else if(!personId) {
      // The original inquiry is still waiting on CRM delivery. The saved call time
      // travels with that same event when delivery succeeds.
      entry.callTimeUpdate.crmDone=false;
    }
    if(!entry.callTimeUpdate.inboxDone){
      const subject=(crmError?'[ACTION REQUIRED - CRM SYNC FAILED] ':'')+'[PRIME website] Call time update: '+String(entry.lead.name||'').replace(/[\r\n]/g,' ')+', '+inquiryId.slice(0,8);
      const lines=[
        'Preferred call time update for an existing website inquiry.',
        'This is not a new lead.',
        'Inquiry ID: '+inquiryId,
        'Name: '+entry.lead.name,
        'Email: '+entry.lead.email,
        'Phone: '+(entry.lead.phone || 'not provided'),
        'Property: '+(titleCaseAddress(entry.lead.propertyAddress || entry.lead.listingAddr || '') || 'not specified'),
        'Preferred call time: '+preferredTime,
        personId?'CRM: https://primebrokerage.followupboss.com/2/people/view/'+personId:'CRM contact: pending',
        crmError?'CRM error: '+crmError:'CRM note: '+(personId?'recorded':'pending with the original inquiry'),
      ];
      const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const result=await (sendMail || mailSender(env))({
        to:INBOX,from:{name:'PRIME Website',address:env.MAIL_FROM},replyTo:{name:entry.lead.name,address:entry.lead.email},
        subject,text:lines.join('\n'),html:lines.map(line=>'<p>'+escape(line)+'</p>').join(''),
        messageId:'<call-time-'+inquiryId+'@primebrokerage.ca>',
      });
      const accepted=(result?.accepted || []).some(v=>String(typeof v==='object'?v.address:v).toLowerCase()===INBOX);
      if(!accepted)throw Error('Inbox recipient not accepted');
      entry.callTimeUpdate.inboxDone=true;
    }
    entry.callTimeUpdate.done=entry.callTimeUpdate.inboxDone && (!personId || entry.callTimeUpdate.crmDone);
    entry.callTimeUpdate.updatedAt=now;
    await save(store,found.name,entry);
    return {status:crmError?202:200,body:{ok:true,inquiry_id:inquiryId,reference:entry.id,updated:true,visitorEmail:false,queued:!!crmError,...crmDelivery(entry)}};
  });
}
export function startLeadRetryLoop({env=process.env,intervalMs=30000,recover=retryPending}={}) {
  if(globalThis.__primeLeadRetryLoop)return globalThis.__primeLeadRetryLoop;
  const tick=()=>{recover({env}).catch(()=>{});};
  tick();
  const timer=setInterval(tick,intervalMs);
  if(typeof timer.unref==='function')timer.unref();
  globalThis.__primeLeadRetryLoop=timer;
  return timer;
}
export async function retryPending({env=process.env,fetcher=fetch,sendMail,directory=env.LEAD_DIRECTORY || 'data/leads',now=Date.now(),pause}={}) {
  const canDeliver=deliveryConfiguration(env).ready && env.PRIME_TEST_MODE!=='1';
  const result={processed:0,corrupt:0};
  const store=outboxStore(directory);
  let files;try{files=await store.list();}catch(e){if(e.code==='ENOENT')return result;throw e;}
  for(const name of files.filter(f=>f.endsWith('.json'))){const file=store.file(name);
    try { await locked(file,async()=>{
      const entry=await readEntry(store,name);
      // Do not silently discard an unresolved affirmative request with an old inquiry.
      if(entry.delivered && !entry.stableIntake && !pendingNewsletterRequest(entry) && now-entry.createdAt>=30*86400000) { await store.remove(name); return; }
      if(entry.delivered && entry.lead && now-entry.createdAt>=300000) {
        entry.inquiryId=entry.inquiryId || entry.id;
        entry.firstDiscovery=entry.firstDiscovery || entry.lead.firstDiscovery || null;
        entry.currentInquiry=entry.currentInquiry || entry.lead.currentInquiry || null;
        delete entry.lead; delete entry.route; entry.redactedAt=now; await save(store,name,entry);
      }
      // Account-service work must be retried through the account worker, which
      // checks closure/holds. Generic inquiry recovery has no such authority.
      if(canDeliver && !entry.stableIntake && entry.lead?.kind!=='portal' && !entry.testOnly && !entry.delivered)await deliver(store,name,entry,{env,fetcher,sendMail,now,pause});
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
