import fs from 'node:fs/promises';
import path from 'node:path';
import {acceptLead} from '../../lib/leads.mjs';
const directory=process.env.PRIME_RECEIPT_TEST_DIRECTORY;
const record=async channel=>fs.appendFile(path.join(directory,'provider-calls.ndjson'),JSON.stringify({channel})+'\n');
const fetcher=async(url,options={})=>{
  if(!url.startsWith('https://api.followupboss.com/v1/'))throw Error('Unexpected provider');
  if(url.includes('/people?'))return Response.json({people:[{id:49429,assignedTo:'Existing owner'}]});
  if(url.endsWith('/events')) {
    await record('crm');
    await new Promise(resolve=>setTimeout(resolve,150));
    return Response.json({id:49429,assignedUserId:9,assignedTo:'Existing owner'},{status:201});
  }
  if(url.includes('/tasks?'))return Response.json({tasks:[]});
  if(url.endsWith('/tasks')) {await record('task');return Response.json({id:707});}
  throw Error('Unexpected request');
};
process.on('message',async message=>{
  if(message!=='go')return;
  try {
    const result=await acceptLead({name:'Owner controlled test',email:'jkonikow@gmail.com',kind:'info',listingId:'LOCAL-ONLY',sourcePage:'/listing/local-only',consent:true,dealsOptIn:process.env.PRIME_RECEIPT_TEST_CHECKED==='1'}, {
      directory,now:Date.parse('2026-11-19T20:00:00Z'),
      env:{FUB_API_KEY:'local-mock',SMTP_HOST:'local.invalid',SMTP_USER:'local-mock',SMTP_PASS:'local-mock',MAIL_FROM:'website@primebrokerage.ca'},
      fetcher,sendMail:async message=>{
        const to=String(typeof message.to==='object'?message.to.address:message.to||'').toLowerCase();
        if(to==='info@primebrokerage.ca')await record('email');
        return{accepted:[to]};
      }
    });
    process.send({result},()=>process.disconnect());
  } catch(error) {process.send({error:error.message},()=>process.disconnect());process.exitCode=1;}
});
process.send('ready');
