import test from 'node:test';
import assert from 'node:assert/strict';
import { propertyAssetClass } from '../lib/property-context.mjs';
import { validateLead, routeLead, leadEvent } from '../lib/leads.mjs';

test('land and farm subtypes keep their Farm & Land intake even under Commercial property type', () => {
  for (const property of [
    { PropertyType: 'Commercial', PropertySubType: 'Land' },
    { PropertyType: 'Commercial', PropertySubType: 'Farm' },
    { PropertyType: 'Residential Freehold', PropertySubType: 'Vacant Land' },
    { PropertyType: 'Farm' },
  ]) {
    const asset = propertyAssetClass(property);
    const inquiry = validateLead({name:'PRIME synthetic QA',email:'info+site-context-qa@primebrokerage.ca',consent:true,kind:'showing',intent:'buy',asset});
    assert.equal(asset, 'farm');
    assert.equal(routeLead(inquiry).owner, undefined);
    assert.equal(leadEvent(inquiry).person.assignedTo, undefined);
    assert.ok(routeLead(inquiry).tags.includes('PRIME-Web:Class:farms_land'));
    assert(leadEvent(inquiry).person.tags.includes('PRIME-Web:Asset:farm'));
  }
});

test('ordinary commercial, residential and recreational properties retain distinct intake context', () => {
  assert.equal(propertyAssetClass({PropertyType:'Commercial',PropertySubType:'Retail'}), 'commercial');
  assert.equal(propertyAssetClass({PropertyType:'Residential Freehold',PropertySubType:'Detached'}), 'residential');
  assert.equal(propertyAssetClass({PropertyType:'Recreational'}), 'recreational');
  assert.equal(propertyAssetClass({PropertyType:'Residential Freehold',PropertySubType:'Cottage'}), 'recreational');
});
