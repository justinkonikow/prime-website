import test from 'node:test';import assert from 'node:assert/strict';import {planExeterInquiry,PROPOSED_URL} from '../review/exeter-sign/lead-plan.mjs';
const person={name:'Synthetic Exeter QA',email:'synthetic@example.invalid',consent:true};
test('Exeter sign rental/commercial paths keep property/source and intended account lead while segment/panel tags stay distinct',()=>{
 const r=planExeterInquiry({...person,segment:'residential'},'?utm_content=luvu-a');const c=planExeterInquiry({...person,segment:'commercial',proposedUse:'Synthetic office request',requestedArea:'Tenant preference only'},'?utm_content=luvu-b');
 assert.equal(PROPOSED_URL,'https://www.primebrokerage.ca/exeter-leasing');
 for(const p of [r,c]){assert.equal(p.lead.propertyAddress,'228 McConnell Street, Exeter, ON N0M 1S3');assert.equal(p.lead.intent,'rent');assert.equal(p.proposedRouting.sourceId,172);assert.equal(p.event.person.assignedTo,'Ryan McLean');assert.equal(p.proposedRouting.inbox,'info@primebrokerage.ca');assert.equal(p.lead.agentEmail,'ryan@primebrokerage.ca');assert(!JSON.stringify(p).includes('88 York'));}
 assert.equal(r.lead.asset,'residential');assert.equal(c.lead.asset,'commercial');assert(r.proposedRouting.tags.includes('PRIME-Web:Segment:Residential'));assert(c.proposedRouting.tags.includes('PRIME-Web:Segment:Commercial'));assert(r.proposedRouting.tags.includes('PRIME-Web:Panel:luvu-a'));assert(c.proposedRouting.tags.includes('PRIME-Web:Panel:luvu-b'));
 assert(c.lead.message.includes('tenant preference, not offered premises'));assert(!r.lead.message.includes('Synthetic office request'));
});
test('existing Exeter inquiry contact retains owner and arbitrary owner/property/source overrides are ignored',()=>{
 const p=planExeterInquiry({...person,segment:'commercial',agentEmail:'wrong@example.invalid',propertyAddress:'88 York',owner:'someone else'},'?utm_source=arbitrary&utm_content=unknown',{existingContact:{id:55,assignedTo:'Existing owner'}});
 assert.equal(p.event.person.id,55);assert.equal(p.event.person.assignedTo,undefined);assert.equal(p.event.person.assignedUserId,undefined);assert.equal(p.lead.campaign.utm_source,'exeter-sign');assert.equal(p.lead.campaign.utm_content,'unattributed');assert.equal(p.lead.agentEmail,'ryan@primebrokerage.ca');
});
test('missing contact consent or segment cannot create an Exeter inquiry plan',()=>{
 assert.throws(()=>planExeterInquiry({...person,segment:'residential',consent:false}));assert.throws(()=>planExeterInquiry(person));assert.throws(()=>planExeterInquiry({...person,segment:'commercial',email:'bad'}));
});
