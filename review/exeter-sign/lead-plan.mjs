import {validateLead,leadEvent,routeLead} from '../../lib/leads.mjs';
export const EXETER_PROPERTY={key:'228-mcconnell-exeter',name:'West Market Lofts',address:'228 McConnell Street, Exeter, ON N0M 1S3',accountLead:'Ryan McLean',agentEmail:'ryan@primebrokerage.ca'};
export const PROPOSED_URL='https://www.primebrokerage.ca/exeter-leasing';
export function planExeterInquiry(input,query='',{existingContact}={}){
 if(!['residential','commercial'].includes(input?.segment))throw Error('Choose apartments or commercial space.');
 const q=new URLSearchParams(query),panel=['luvu-a','luvu-b'].includes(q.get('utm_content'))?q.get('utm_content'):'unattributed';
 const commercial=input.segment==='commercial';
 const details=[commercial?'Commercial leasing inquiry':'Apartment rental inquiry',
   commercial?`Business / proposed use: ${String(input.proposedUse||'not provided').slice(0,300)}`:`Apartment preference: ${String(input.bedrooms||'not specified').slice(0,80)}`,
   `Requested timing: ${String(input.timing||'not specified').slice(0,100)}`,
   commercial?`Requested area (tenant preference, not offered premises): ${String(input.requestedArea||'not specified').slice(0,100)}`:'',String(input.message||'').slice(0,2000)].filter(Boolean).join('\n');
 const lead=validateLead({name:input.name,email:input.email,phone:input.phone,consent:input.consent,kind:'info',intent:'rent',asset:commercial?'commercial':'residential',city:'Exeter',propertyAddress:EXETER_PROPERTY.address,agentEmail:EXETER_PROPERTY.agentEmail,sourcePage:'/exeter-leasing',subject:`Exeter sign / QR - ${commercial?'commercial':'apartments'}`,message:details,campaign:{utm_source:'exeter-sign',utm_medium:'qr',utm_campaign:'west-market-leasing',utm_content:panel}});
 const tags=[...routeLead(lead).tags,'PRIME-Web:Campaign:Exeter-Sign-QR','PRIME-Web:Property:228-McConnell-Exeter',`PRIME-Web:Segment:${commercial?'Commercial':'Residential'}`,`PRIME-Web:Panel:${panel}`];
 const event=leadEvent(lead,{existing:existingContact});event.person.tags=tags;if(!existingContact)event.person.assignedTo=EXETER_PROPERTY.accountLead;
 return {lead,event,proposedRouting:{source:'PRIME Website Replacement',sourceId:172,newContactOwner:'Ryan McLean',existingContactOwner:'preserve current owner',inbox:'info@primebrokerage.ca',requestedAgentEmail:EXETER_PROPERTY.agentEmail,tags},holds:['Review only; not integrated into live delivery','Confirm advertised commercial premises, availability and storefront association','Approve URL, privacy wording, property authority and receiving owner before release']};
}
