import {assertCommercialRecord} from './commercial-record-validation.mjs';
// Isolated per-record consumer. Delivery algorithm derived from maintained leads.mjs;
// no automatic retention, no queue rescan and no acquisition of coordinator-held locks.
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {INBOX,leadEvent,notification,validateLead,deliveryConfiguration,routeLead} from './leads.mjs';
import {createCommercialDelivery} from './commercial-delivery.mjs';
async function save(file,entry){
 const tmp=file+'.'+randomUUID()+'.tmp';let h;
 try{h=await fs.open(tmp,'wx',0o600);await h.writeFile(JSON.stringify(entry));await h.sync();await h.close();h=null;await fs.rename(tmp,file);
 const dir=await fs.open(path.dirname(file),'r');try{await dir.sync();}finally{await dir.close();}}
 finally{if(h)await h.close();await fs.unlink(tmp).catch(()=>{});}
}
async function deliver(file,entry,{env,fetcher,sendMail,now}) {
  if(entry.testOnly){Object.values(entry.channels).forEach(c=>c.done=true);entry.delivered=true;await save(file,entry);return;}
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
        if((existing && person.id!==existing.id) || (person.assignedUserId!==undefined && (existing?.assignedUserId || assignedUserId) && person.assignedUserId!==(existing?.assignedUserId || assignedUserId)) || (person.assignedTo!==undefined && existing?.assignedTo && person.assignedTo!==existing.assignedTo))throw Object.assign(Error('CRM receipt identity requires reconciliation'),{manual:true});
        c.personId=person.id;c.assignedTo=person.assignedTo || null;c.assignedUserId=person.assignedUserId || null;
      } else if(channel==='followup') {
        const crm=entry.channels.crm;
        if(!crm.assignedUserId && !crm.assignedTo)throw Object.assign(Error('Follow-up owner missing'),{manual:true});
        const name=entry.lead.kind==='portal'?`PRIME portal: account service ${entry.id}`:`PRIME website: follow up ${entry.id}`;
        // A saved task ID survives an exit between creation and verification. Never
        // repeat task creation or fall back to a name search when that ID exists.
        let task;
        if(c.taskId!==undefined){
          if(!(Number.isSafeInteger(c.taskId) && c.taskId>0))throw Object.assign(Error('Saved task reference requires reconciliation'),{manual:true});
          task={id:c.taskId};
        } else {
          const url=new URL('https://api.followupboss.com/v1/tasks');url.searchParams.set('personId',crm.personId);url.searchParams.set('name',entry.id);
          const lookup=await fetcher(url.href,{headers:auth,signal:AbortSignal.timeout(15000)});
          if(!lookup.ok)throw Object.assign(Error('Follow-up lookup failed'),{status:lookup.status});
          const data=await lookup.json();if(!Array.isArray(data.tasks))throw Error('Invalid task lookup');
          task=data.tasks.find(t=>t.name===name);
        }
        if(task && c.taskId===undefined && (!(Number.isSafeInteger(task.id) && task.id>0) || task.personId!==crm.personId || (task.assignedUserId!==undefined && crm.assignedUserId && task.assignedUserId!==crm.assignedUserId) || (task.assignedTo!==undefined && crm.assignedTo && task.assignedTo!==crm.assignedTo)))throw Object.assign(Error('Existing task receipt requires reconciliation'),{manual:true});
        if(!task) {
          const res=await fetcher('https://api.followupboss.com/v1/tasks',{method:'POST',headers:auth,
            body:JSON.stringify({personId:crm.personId,...(crm.assignedUserId?{assignedUserId:crm.assignedUserId}:{assignedTo:crm.assignedTo}),
              name,type:'Follow Up',isCompleted:false,dueDateTime:new Date(entry.createdAt+15*60000).toISOString(),remindSecondsBefore:0}),signal:AbortSignal.timeout(15000)});
          if(![200,201].includes(res.status))throw Object.assign(Error('Follow-up task rejected'),{status:res.status});
          task=await res.json();
        }
        if((task.personId!==undefined && task.personId!==crm.personId) || (task.assignedUserId!==undefined && crm.assignedUserId && task.assignedUserId!==crm.assignedUserId) || (task.assignedTo!==undefined && crm.assignedTo && task.assignedTo!==crm.assignedTo))throw Object.assign(Error('Task receipt identity requires reconciliation'),{manual:true});
        if(!(Number.isSafeInteger(task.id) && task.id>0))throw Error('Follow-up task reference missing');c.taskId=task.id;
        // Persist identity before the read-back. Existing durable pre-send claims
        // remain untouched, including on ambiguous responses and process exits.
        await save(file,entry);
        try {
          const receipt=await fetcher(`https://api.followupboss.com/v1/tasks/${c.taskId}`,{headers:auth,signal:AbortSignal.timeout(15000)});
          if(receipt.status!==200)throw Error('Task read-back unavailable');
          const verified=await receipt.json();
          if(verified?.id!==c.taskId || verified.personId!==crm.personId || verified.name!==name ||
             (crm.assignedUserId ? verified.assignedUserId!==crm.assignedUserId : verified.assignedTo!==crm.assignedTo) ||
             (crm.assignedTo && verified.assignedTo!==undefined && verified.assignedTo!==crm.assignedTo))throw Error('Task read-back incomplete or conflicting');
        }catch{throw Object.assign(Error('Task read-back requires reconciliation'),{manual:true});}

      } else {
        const result=await sendMail(notification(entry,env));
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
    entry.delivered=Object.values(entry.channels).every(c=>c.done);await save(file,entry);
  }
}

export async function consumeCommercialSnapshot(files,{directory,env,now=Date.now(),fetcher,sendMail}={}){
 if(env?.COMMERCIAL_SNAPSHOT_REVIEWED!=='1' || env?.COMMERCIAL_ENQUEUE_EXCLUSIVE_APPROVED!=='1')throw Error('Snapshot integration review required');
 if(env.PRIME_TEST_MODE==='1' || !deliveryConfiguration(env).ready)throw Error('Live delivery configuration required');
 if(!path.isAbsolute(directory || '') || !Array.isArray(files) || !Object.isFrozen(files) || files.length>1000 || new Set(files).size!==files.length || !files.every(n=>/^[a-f0-9]{64}\.json$/.test(n)))throw Error('Invalid frozen snapshot');
 const transports=createCommercialDelivery({fetcher,sendMail}).transportOptions({env,directory,now});
 let processed=0,manual=0;
 for(const name of files){
  const file=path.join(directory,name),stat=await fs.lstat(file);if(!stat.isFile() || stat.isSymbolicLink() || stat.size>65536)throw Error('Invalid queue record');
  const entry=JSON.parse(await fs.readFile(file,'utf8'));
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(entry?.id || '') || !Number.isFinite(entry.createdAt) || typeof entry.delivered!=='boolean' || entry.testOnly!==false || !['crm','email','followup'].every(k=>typeof entry.channels?.[k]?.done==='boolean' && Number.isSafeInteger(entry.channels[k].attempts) && entry.channels[k].attempts>=0))throw Error('Invalid queue record');
  assertCommercialRecord(entry);
  const complete=['crm','email','followup'].every(k=>entry.channels[k].done);if(complete!==entry.delivered)throw Error('Inconsistent queue record');
  if(entry.delivered){processed++;continue;} // No redaction or deletion.
  validateLead(entry.lead);if(!entry.route || entry.route.owner!==routeLead(entry.lead).owner)throw Error('Missing route');
  await deliver(file,entry,{...transports,now});
  if(Object.values(entry.channels).some(c=>c.manual))manual++;
  processed++;
 }
 return {processed,manual,corrupt:0};
}
