// Common evidence checks for enqueue duplicate receipts and snapshot delivery.
export function assertCommercialRecord(record){
 const positive=id=>Number.isSafeInteger(id) && id>0;
 if(!record || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(record.id || '') || !Number.isFinite(record.createdAt) || record.createdAt<0 || record.testOnly!==false || typeof record.delivered!=='boolean')throw Error('Invalid record identity');
 const channels=['crm','email','followup'];
 for(const key of channels){const c=record.channels?.[key];if(typeof c?.done!=='boolean')throw Error('Invalid channel state');
  if(c.done && (!Number.isFinite(c.acceptedAt) || c.acceptedAt<0))throw Error('Missing channel receipt');
 }
 const c=record.channels;
 if(c.crm.done && !positive(c.crm.personId))throw Error('Invalid CRM receipt');
 if(c.followup.done && (!c.crm.done || !positive(c.followup.taskId)))throw Error('Invalid task receipt');
 if(record.delivered!==channels.every(k=>c[k].done))throw Error('Inconsistent delivery');
 if(!record.delivered && !record.lead)throw Error('Missing pending inquiry');
}
