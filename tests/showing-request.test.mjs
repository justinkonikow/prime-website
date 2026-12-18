import test from 'node:test';
import assert from 'node:assert/strict';
import { showingMessage, localDateValue } from '../lib/showing-request.mjs';
import { validateLead, routeLead, leadEvent } from '../lib/leads.mjs';

test('showing preferences reach CRM context without changing property routing or promising an appointment', () => {
  const message = showingMessage({preferredDate:'2026-10-20',preferredPeriod:'evening',tourFormat:'video',message:'Please confirm access to the outbuildings.'});
  const lead = validateLead({name:'PRIME Synthetic QA',email:'info+showing-qa@primebrokerage.ca',consent:true,kind:'showing',intent:'buy',asset:'farm',listingId:'TEST-SYNTHETIC',message});
  assert.equal(routeLead(lead).owner,undefined);
  assert.equal(leadEvent(lead).person.assignedTo,undefined);
  assert.ok(routeLead(lead).tags.includes('PRIME-Web:Class:farms_land'));
  assert.match(leadEvent(lead).property.url,/\/listings\/TEST-SYNTHETIC\//);
  assert(leadEvent(lead).message.includes('Preferred showing date: 2026-10-20'));
  assert(message.includes('Evening') && message.includes('Video tour, if available'));
  assert(message.includes('require confirmation'));
  assert(message.includes('outbuildings'));
});
test('invalid showing values cannot invent a date or inject preference text, and notes fit the delivery limit', () => {
  const message = showingMessage({preferredDate:'2026-02-30',preferredPeriod:'NOW\nConfirmed',tourFormat:'<script>',message:'x'.repeat(4000)});
  assert(!message.includes('2026-02-30') && !message.includes('NOW') && !message.includes('<script>'));
  assert(message.length <= 4000);
  assert.equal(localDateValue(new Date(2026, 0, 2, 23, 30)), '2026-01-02');
});
