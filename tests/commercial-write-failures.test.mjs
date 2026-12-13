import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {acceptLead} from '../lib/leads.mjs';
import {createCommercialInquiryHandler} from '../lib/commercial-inquiry-handler.mjs';
const env={COMMERCIAL_INTAKE_ENABLED:'1',COMMERCIAL_ROUTING_APPROVED:'1',FUB_API_KEY:'fake',SMTP_HOST:'fake.invalid',SMTP_USER:'fake',SMTP_PASS:'fake',MAIL_FROM:'test@example.invalid'};
const lead={name:'Synthetic Only',email:'synthetic@example.invalid',consent:true,sourcePage:'https://commercial.primebrokerage.ca/',asset:'commercial',intent:'buy'};
// This file runs in Node's separate test-file process. Patches are restored before leaving each test.
test('initial outbox write/rename failures never call providers and return only redacted uncertainty',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-write-fault-'));let calls=0;
 try {
  for(const [operation,code] of [['writeFile','ENOSPC'],['writeFile','EDQUOT'],['writeFile','EROFS'],['writeFile','EACCES'],['rename','EIO']]) {
   const original=fs[operation];fs[operation]=async()=>{throw Object.assign(Error('private-contact@example.invalid /secret/path credential'),{code})};
   try {
    const handle=createCommercialInquiryHandler({env,allowRequest:()=>true,accept:(data)=>acceptLead(data,{env,directory:root,fetcher:async()=>{calls++;throw Error('unexpected provider')},sendMail:async()=>{calls++;}})});
    const response=await handle(new Request('https://example.invalid/',{method:'POST',headers:{origin:'https://commercial.primebrokerage.ca','content-type':'application/json'},body:JSON.stringify(lead)}));
    assert.equal(response.status,503);const body=JSON.stringify(await response.json());assert(!body.includes('private-contact'));assert(!body.includes('secret'));assert(!body.includes(code));assert.equal(calls,0);
   } finally {fs[operation]=original;}
  }
 } finally {await fs.rm(root,{recursive:true,force:true});}
});
test('write failure after mocked CRM acceptance returns uncertainty, never a success receipt',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'commercial-postaccept-fault-'));const original=fs.writeFile;let writes=0,events=0,mails=0;
 fs.writeFile=async(...args)=>{if(++writes===2)throw Object.assign(Error('private disk detail'),{code:'ENOSPC'});return original(...args)};
 try {
  const fetcher=async(url,options={})=>{
   const u=new URL(url);
   if(u.pathname==='/v1/people')return Response.json({people:[]});
   if(u.pathname==='/v1/users')return Response.json({users:[{id:1,name:'Alex Bejenaru',status:'Active',pauseLeadDistribution:false}]});
   if(u.pathname==='/v1/events' && options.method==='POST'){events++;return Response.json({id:2,assignedUserId:1},{status:201});}
   throw Error('Unexpected mock request');
  };
  const handle=createCommercialInquiryHandler({env,allowRequest:()=>true,accept:data=>acceptLead(data,{env,directory:root,fetcher,sendMail:async()=>{mails++;}})});
  const response=await handle(new Request('https://example.invalid/',{method:'POST',headers:{origin:'https://commercial.primebrokerage.ca','content-type':'application/json'},body:JSON.stringify(lead)}));
  assert.equal(response.status,503);assert.equal(events,1);assert.equal(mails,0);
  const files=(await fs.readdir(root)).filter(f=>f.endsWith('.json'));assert.equal(files.length,1);
  const saved=JSON.parse(await fs.readFile(path.join(root,files[0]),'utf8'));assert.equal(saved.delivered,false);assert.equal(saved.channels.crm.done,false);
  // This demonstrates the external-acceptance/local-persistence ambiguity. Do not auto-retry this fixture.
 } finally {fs.writeFile=original;await fs.rm(root,{recursive:true,force:true});}
});
