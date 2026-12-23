import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {acceptLead,retryPending,queueSummary,routeLead,validateLead,leadEvent,notification,INBOX} from '../lib/leads.mjs';
const lead={name:'Synthetic QA',email:'qa@example.invalid',consent:true,message:'Local QA only'};
const env={FUB_API_KEY:'synthetic',SMTP_HOST:'test.invalid',SMTP_USER:'synthetic',SMTP_PASS:'synthetic',MAIL_FROM:'website@primebrokerage.ca'};
const team=[{id:1,name:'Alex Bejenaru',email:'alex@primebrokerage.ca',status:'Active',pauseLeadDistribution:false},{id:2,name:'Justin Konikow',email:'justin@primebrokerage.ca',status:'Active',pauseLeadDistribution:false},{id:3,name:'Ryan McLean',email:'ryan@primebrokerage.ca',status:'Active',pauseLeadDistribution:false}];
async function scenario(fn){const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-leads-'));const sent=[],mail=[];
 const opts={env,directory,now:1000000,pause:async()=>{},fetcher:async(u,o)=>{
  if(u.includes('/tasks?'))return Response.json({tasks:[]});
  if(u.endsWith('/tasks'))return Response.json({id:707});
  if(u.includes('/people?'))return Response.json({people:[]});
  if(u.includes('/users?'))return Response.json({users:team});
  sent.push(JSON.parse(o.body));return Response.json({id:101,assignedTo:'Alex Bejenaru',assignedUserId:1},{status:201});},
 sendMail:async message=>{mail.push(message);return {accepted:[INBOX],messageId:message.messageId};}};
 try{await fn({opts,sent,mail,read:async()=>JSON.parse(await fs.readFile(path.join(directory,(await fs.readdir(directory)).find(f=>f.endsWith('.json'))),'utf8'))});}finally{await fs.rm(directory,{recursive:true});}}
test('both channels required before accepting a live inquiry',async()=>{for(const missing of ['FUB_API_KEY','SMTP_HOST','SMTP_USER','SMTP_PASS','MAIL_FROM']){const r=await acceptLead(lead,{env:{...env,[missing]:''}});assert.equal(r.status,503);assert.equal(r.body.ok,false);}});
test('property, seller, farm, recruiting, area and campaign context remain distinct',()=>{
 const seller=validateLead({...lead,kind:'walkthrough',city:'London',propertyAddress:'123 Test St',campaign:{utm_source:'Google',utm_campaign:'valuation'}});
 assert.equal(routeLead(seller).intake,INBOX);assert.equal(routeLead(seller).owner,undefined);assert.equal(leadEvent(seller).type,'Seller Inquiry');assert.equal(leadEvent(seller).property.street,'123 Test St');assert.equal(leadEvent(seller).campaign.campaign,'valuation');
 assert.equal(routeLead(validateLead({...lead,asset:'farm'})).owner,undefined);assert.ok(routeLead(validateLead({...lead,asset:'farm'})).tags.includes('PRIME-Web:Class:farms_land'));
 const recruit=leadEvent(validateLead({...lead,kind:'recruiting',asset:'farm'}));assert.equal(recruit.source,'PRIME Website Replacement');assert.ok(recruit.person.tags.includes('PRIME-Web:Recruiting'));assert.match(recruit.message,/Marketing subscription: not requested/);
 assert.ok(leadEvent(seller).person.tags.includes('PRIME-Web:Area:london'));
 assert.throws(()=>validateLead(null));
});
test('new contact is left for CRM intake and inbox copy always goes to info',async()=>scenario(async({opts,sent,mail,read})=>{
 const r=await acceptLead(lead,opts);assert.equal(r.status,200);assert.equal(r.body.queued,false);assert.equal(sent[0].person.assignedUserId,undefined);assert.equal(sent[0].person.assignedTo,undefined);assert.equal(sent[0].source,'PRIME Website Replacement');assert.equal(mail[0].to,INBOX);assert.equal(mail[0].replyTo.address,lead.email);assert.match(mail[0].text,/CRM status: accepted/);assert.match(mail[0].text,/people\/view\/101/);assert.match(mail[0].text,/Intake: info@primebrokerage.ca/);assert.equal((await read()).delivered,true);
}));
test('concurrent repeated submissions share one receipt and one delivery per channel',async()=>scenario(async({opts,sent,mail})=>{
 const results=await Promise.all(Array.from({length:8},()=>acceptLead(lead,opts)));assert.equal(new Set(results.map(r=>r.body.reference)).size,1);assert.equal(sent.length,1);assert.equal(mail.length,1);
}));
test('email failure is saved; restart retry delivers only email, using same receipt',async()=>scenario(async({opts,sent,mail,read})=>{
 const failed=await acceptLead(lead,{...opts,sendMail:async()=>{throw Error('SMTP unavailable');}});assert.equal(failed.status,202);assert.equal(failed.body.queued,true);assert.equal((await read()).channels.crm.done,true);
 const repeated=await acceptLead(lead,opts);assert.equal(repeated.body.reference,failed.body.reference);assert.equal(sent.length,1);assert.equal(mail.length,0);
 await retryPending({...opts,now:1030001});assert.equal(sent.length,1);assert.equal(mail.length,1);assert.equal((await read()).delivered,true);assert.equal(mail[0].messageId,`<${failed.body.reference}@primebrokerage.ca>`);
}));
test('CRM outage still sends inbox copy, and recovery never repeats accepted email',async()=>scenario(async({opts,sent,mail,read})=>{
 const failed=await acceptLead(lead,{...opts,fetcher:async()=>new Response('',{status:503})});assert.equal(failed.status,202);assert.equal(mail.length,1);assert.match(mail[0].text,/CRM status: pending/);
 await retryPending({...opts,now:1030001});assert.equal(sent.length,1);assert.equal(mail.length,1);assert.equal((await read()).delivered,true);
}));
test('archived source is flagged for review instead of claiming delivery or auto retrying',async()=>scenario(async({opts,mail,read})=>{
 const fetcher=async(u,o)=>u.includes('/events')?new Response(null,{status:204}):opts.fetcher(u,o);
 const r=await acceptLead(lead,{...opts,fetcher});assert.equal(r.status,202);assert.equal(r.body.queued,true);assert.equal((await read()).channels.crm.manual,true);assert.equal(mail.length,1);assert.deepEqual(await queueSummary(opts.directory),{pending:1,needsReview:1,corrupt:0});
 await retryPending({...opts,now:1030001});assert.equal((await read()).channels.crm.done,false);
}));
test('existing contact keeps owner; CRM event attaches to matching person ID',async()=>scenario(async({opts,sent})=>{
 await acceptLead({...lead,kind:'seller'},{...opts,fetcher:async(u,o)=>u.includes('/people?')?Response.json({people:[{id:55,assignedTo:'Another existing owner'}]}):opts.fetcher(u,o)});
 assert.equal(sent[0].person.id,55);assert.equal(sent[0].person.assignedUserId,undefined);assert.equal(sent[0].person.assignedTo,undefined);
}));
test('phone match preserves owner even when email is new',async()=>scenario(async({opts,sent})=>{
 await acceptLead({...lead,phone:'5195550100'},{...opts,fetcher:async(u,o)=>u.includes('phone=')?Response.json({people:[{id:77}]}):opts.fetcher(u,o)});assert.equal(sent[0].person.id,77);
}));
test('ambiguous CRM matches still deliver, tagged for routing review',async()=>scenario(async({opts,sent,mail,read})=>{
 await acceptLead(lead,{...opts,fetcher:async(u,o)=>u.includes('/people?')?Response.json({people:[{id:4},{id:5}]}):opts.fetcher(u,o)});
 assert.equal(sent.length,1);assert.equal(sent[0].person.id,undefined);assert.ok(sent[0].person.tags.includes('PRIME-Web:Routing-Review'));
 assert.match(sent[0].message,/matched Follow Up Boss contacts 4, 5/);assert.equal(mail.length,1);assert.equal((await read()).channels.crm.done,true);
}));
test('a requested agent is a label for intake and is not assigned',async()=>scenario(async({opts,sent})=>{
 await acceptLead({...lead,agentEmail:'ryan@primebrokerage.ca'},opts);
 assert.equal(sent[0].person.assignedUserId,undefined);assert.equal(sent[0].person.assignedTo,undefined);
 assert.ok(sent[0].person.tags.includes('PRIME-Web:Agent-Requested'));
 assert.match(sent[0].message,/not assigned/);
}));
test('unaccepted info recipient cannot be marked delivered',async()=>scenario(async({opts,read})=>{
 const r=await acceptLead(lead,{...opts,sendMail:async()=>({accepted:[],rejected:[INBOX]})});assert.equal(r.status,202);assert.equal((await read()).channels.email.done,false);
}));
test('notification escapes user text and fixes recipient even if raw form requests someone else',async()=>scenario(async({opts,mail})=>{
 await acceptLead({...lead,name:'<script>Test</script>',to:'someone@example.invalid'},opts);assert.equal(mail[0].to,INBOX);assert.doesNotMatch(mail[0].html,/<script>/);assert.match(mail[0].html,/&lt;script&gt;/);
}));
test('test receipts never suppress live deliveries',async()=>scenario(async({opts,sent,mail})=>{
 const synthetic=await acceptLead(lead,{...opts,env:{PRIME_TEST_MODE:'1'},fetcher:()=>{throw Error('Test must not call network');},sendMail:()=>{throw Error('Test must not email');}});assert.equal(synthetic.body.testOnly,true);
 const live=await acceptLead(lead,opts);assert.equal(live.body.testOnly,false);assert.equal(sent.length,1);assert.equal(mail.length,1);assert.notEqual(synthetic.body.reference,live.body.reference);
}));

test('website inquiries create a prompt task for the confirmed CRM owner',async()=>scenario(async({opts,read})=>{
 let task;await acceptLead(lead,{...opts,fetcher:async(u,o)=>{if(u.endsWith('/tasks'))task=JSON.parse(o.body);return opts.fetcher(u,o);}});
 assert.equal(task.assignedUserId,1);assert.equal(task.personId,101);assert.equal(task.type,'Follow Up');assert.equal(task.dueDateTime,new Date(opts.now+15*60000).toISOString());assert.equal((await read()).channels.followup.taskId,707);
}));
test('task retry finds receipt-matched task and does not recreate it or resend lead',async()=>scenario(async({opts,sent,mail,read})=>{
 let posts=0;await acceptLead(lead,{...opts,fetcher:async(u,o)=>{if(u.endsWith('/tasks')){posts++;return new Response('',{status:503});}return opts.fetcher(u,o);}});
 const record=await read();assert.equal(record.delivered,false);
 await retryPending({...opts,now:1030001,fetcher:async(u,o)=>u.includes('/tasks?')?Response.json({tasks:[{id:808,name:`PRIME website: follow up ${record.id}`}]}):opts.fetcher(u,o)});
 assert.equal(posts,3);assert.equal(sent.length,1);assert.equal(mail.length,1);assert.equal((await read()).channels.followup.taskId,808);assert.equal((await read()).delivered,true);
}));

test('a unique email match wins when the phone matches a different contact',async()=>scenario(async({opts,sent,read})=>{
 await acceptLead({...lead,phone:'5195550100'},{...opts,fetcher:async(u,o)=>u.includes('/people?')?Response.json({people:[{id:u.includes('phone=')?88:55,assignedTo:'Email owner'}]}):opts.fetcher(u,o)});
 assert.equal(sent[0].person.id,55);assert.equal(sent[0].person.assignedUserId,undefined);assert.equal((await read()).channels.crm.personId,101);assert.equal((await read()).preservedOwner.assignedTo,'Email owner');
}));


test('farm inquiries use inquiry-only website intake and create an assigned follow-up task',async()=>scenario(async({opts,sent,read})=>{
 await acceptLead({...lead,asset:'farm'},opts);assert.equal(sent[0].source,'PRIME Website Replacement');assert.equal(sent[0].person.assignedUserId,undefined);assert.equal(sent[0].person.assignedTo,undefined);assert.ok(sent[0].person.tags.includes('PRIME-Web:Class:farms_land'));assert.equal((await read()).channels.followup.taskId,707);
}));
test('completed outbox removes inquiry content after duplicate window and retires receipts after thirty days',async()=>scenario(async({opts,read,sent})=>{
 const first=await acceptLead(lead,opts);await retryPending({...opts,now:opts.now+300001});
 const redacted=await read();assert.equal(redacted.lead,undefined);assert.equal(redacted.route,undefined);assert.equal(redacted.id,first.body.reference);assert.equal(redacted.channels.crm.personId,101);
 const second=await acceptLead(lead,{...opts,now:opts.now+300002});assert.notEqual(second.body.reference,first.body.reference);assert.equal(sent.length,2);
 await retryPending({...opts,now:opts.now+31*86400000});assert.deepEqual(await fs.readdir(opts.directory),[]);
}));
test('undelivered inquiry content survives maintenance for retry or manual review',async()=>scenario(async({opts,read})=>{
 await acceptLead(lead,{...opts,fetcher:async()=>new Response(null,{status:403})});await retryPending({...opts,now:opts.now+31*86400000});assert.equal((await read()).lead.email,lead.email);assert.equal((await read()).delivered,false);
}));


test('one malformed outbox record does not stop recovery of unrelated pending inquiries',async()=>scenario(async({opts,sent,mail})=>{
 await acceptLead(lead,{...opts,sendMail:async()=>{throw Error('SMTP outage');}});
 await fs.writeFile(path.join(opts.directory,'broken.json'),'{unreadable');
 const recovered=await retryPending({...opts,now:opts.now+30001});
 assert.equal(recovered.corrupt,1);assert.equal(sent.length,1);assert.equal(mail.length,1);
 assert.deepEqual(await queueSummary(opts.directory),{pending:1,needsReview:1,corrupt:1});
 assert.equal(await fs.readFile(path.join(opts.directory,'broken.json'),'utf8'),'{unreadable');
}));
test('completed-record retention still runs when delivery credentials are unavailable',async()=>scenario(async({opts,read})=>{
 await acceptLead(lead,opts);await retryPending({...opts,env:{},now:opts.now+300001});assert.equal((await read()).lead,undefined);
 await retryPending({...opts,env:{},now:opts.now+31*86400000});assert.deepEqual(await fs.readdir(opts.directory),[]);
}));
test('invalid saved record shape is flagged for review without discarding it',async()=>scenario(async({opts})=>{
 await fs.writeFile(path.join(opts.directory,'invalid.json'),JSON.stringify({id:'broken-shape',createdAt:1,delivered:false}));
 assert.deepEqual(await queueSummary(opts.directory),{pending:1,needsReview:1,corrupt:1});assert.equal((await retryPending(opts)).corrupt,1);
 assert.equal(JSON.parse(await fs.readFile(path.join(opts.directory,'invalid.json'),'utf8')).id,'broken-shape');
}));

test('a fresh Node process recovers persisted email delivery without repeating accepted CRM or task channels',async()=>{
 const {execFile}=await import('node:child_process');const {promisify}=await import('node:util');const run=promisify(execFile);
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'prime-restart-'));const moduleUrl=new URL('../lib/leads.mjs',import.meta.url).href;
 const setup=`import {acceptLead,retryPending,queueSummary,INBOX} from ${JSON.stringify(moduleUrl)}; const env=${JSON.stringify(env)},directory=${JSON.stringify(directory)};`;
 const stub=`async function fetcher(u,o){if(u.includes('/people?'))return Response.json({people:[]});if(u.includes('/users?'))return Response.json({users:${JSON.stringify(team)}});if(u.includes('/tasks?'))return Response.json({tasks:[]});if(u.endsWith('/tasks'))return Response.json({id:707});return Response.json({id:101,assignedTo:'Alex Bejenaru',assignedUserId:1},{status:201});}`;
 try {
  const first=await run(process.execPath,['--input-type=module','-e',setup+stub+`const r=await acceptLead(${JSON.stringify(lead)},{env,directory,now:1000000,fetcher,sendMail:async()=>{throw Error('Temporary SMTP outage');}});console.log(JSON.stringify(r));`]);
  assert.equal(JSON.parse(first.stdout).status,202);
  const second=await run(process.execPath,['--input-type=module','-e',setup+`await retryPending({env,directory,now:1030001,fetcher:async()=>{throw Error('Accepted CRM/task must not be repeated');},sendMail:async m=>({accepted:[INBOX],messageId:m.messageId})});console.log(JSON.stringify(await queueSummary(directory)));`]);
  assert.deepEqual(JSON.parse(second.stdout),{pending:0,needsReview:0,corrupt:0});
  const record=JSON.parse(await fs.readFile(path.join(directory,(await fs.readdir(directory))[0]),'utf8'));assert.equal(record.channels.crm.attempts,1);assert.equal(record.channels.followup.attempts,1);assert.equal(record.channels.email.attempts,2);assert.equal(record.delivered,true);
 }finally{await fs.rm(directory,{recursive:true});}
});
