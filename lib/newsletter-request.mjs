import {createHash} from 'node:crypto';

// A request ledger, not a Mailchimp subscription or a welcome-email trigger.
// Production delivery remains gated on Email Manager's controlled acceptance.
export const MAIN_AUDIENCE = '664ecea680';
export const DEALS_INTEREST = 'd3cd7660ab';
export const DEALS_COPY = "Email me PRIME's Deals of the Week with other property opportunities. I can unsubscribe at any time.";
export const OPTIN_VERSION = 'property-deals-20261119-v1';

export function explicitDealsSelection(raw, {accountService=false}={}) {
  if(accountService || raw?.kind==='recruiting' || raw?.dealsOptIn!==true)return undefined;
  return {topic:'Deals of the Week',emailPermission:true,copy:DEALS_COPY,version:OPTIN_VERSION};
}

export function attachNewsletterRequest(entry, now) {
  const selection=entry.lead?.newsletterSelection;
  if(!selection || entry.newsletterRequest)return false;
  entry.newsletterRequest={
    id:createHash('sha256').update(JSON.stringify([entry.id,DEALS_INTEREST,OPTIN_VERSION])).digest('hex'),
    state:'requested_not_confirmed',audienceId:MAIN_AUDIENCE,
    interests:{[DEALS_INTEREST]:true},email:entry.lead.email,
    receiptId:entry.id,sourcePage:entry.lead.sourcePage,formId:'shared-property-enquiry',
    requestedAt:new Date(now).toISOString(),selection:{...selection},
    testOnly:entry.testOnly,deliveryHeld:true,
  };
  return true;
}

export function pendingNewsletterRequest(entry) {
  return !!entry.newsletterRequest && entry.newsletterRequest.state==='requested_not_confirmed';
}

export function newsletterReceipt(entry) {
  if(!entry.newsletterRequest)return {state:'not_requested'};
  return {state:entry.newsletterRequest.state,topic:entry.newsletterRequest.selection.topic,
    requestId:entry.newsletterRequest.id};
}
